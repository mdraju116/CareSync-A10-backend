import { env } from "../../config/env.js";
import { ApiError } from "../../utils/ApiError.js";
import { Department } from "../departments/department.model.js";
import { Doctor } from "../doctors/doctor.model.js";

export const medicalDisclaimer = "CareSync AI provides general health information only. It cannot diagnose conditions or replace a licensed clinician. For severe, sudden, or life-threatening symptoms, contact local emergency services now.";

interface ChatMessage {
  role: "user" | "model";
  content: string;
}

function terms(text: string): string[] {
  const words = (text.toLowerCase().match(/[a-z]{3,}/g) ?? [])
    .filter((word) => !["the", "and", "for", "with", "have", "what", "can", "you", "from", "that", "this"].includes(word));
  const specialtyAliases: Record<string, string[]> = {
    headache: ["neurology"], headaches: ["neurology"], headace: ["neurology"], headach: ["neurology"], migraine: ["neurology"], migraines: ["neurology"],
    seizure: ["neurology"], seizures: ["neurology"], numbness: ["neurology"],
    heart: ["cardiology"], cardiac: ["cardiology"], chest: ["cardiology"],
    skin: ["dermatology"], rash: ["dermatology"], rashes: ["dermatology"],
    child: ["pediatrics"], children: ["pediatrics"], infant: ["pediatrics"],
    fever: ["general medicine"], cough: ["general medicine"], cold: ["general medicine"], flu: ["general medicine"],
    stomach: ["gastroenterology"], digestion: ["gastroenterology"],
    eye: ["ophthalmology"], vision: ["ophthalmology"],
    bone: ["orthopedics"], joint: ["orthopedics"], joints: ["orthopedics"],
  };
  return [...new Set(words.flatMap((word) => [word, ...(specialtyAliases[word] ?? [])]))];
}

export async function chatWithAssistant(messages: ChatMessage[]) {
  if (!env.geminiApiKey) throw new ApiError(503, "The AI assistant is not configured.");
  const [departments, doctorProfiles] = await Promise.all([
    Department.find({ isActive: true }).select("name slug").sort({ name: 1 }).limit(30).lean(),
    Doctor.find({ status: "Approved", isVerified: true })
      .select("specialty department clinicName location")
      .populate({ path: "user", select: "name", match: { isActive: true } })
      .populate("department", "name")
      .limit(100)
      .lean(),
  ]);
  const doctors = doctorProfiles.filter((doctor) => doctor.user).map((doctor) => ({
    id: String(doctor._id),
    name: (doctor.user as unknown as { name: string }).name,
    specialty: doctor.specialty,
    department: (doctor.department as unknown as { name?: string } | null)?.name ?? null,
    city: doctor.location?.city ?? "",
  }));
  const latestPrompt = messages[messages.length - 1].content;
  const queryTerms = terms(latestPrompt);
  const score = (value: string) => queryTerms.reduce((total, word) => total + (value.toLowerCase().includes(word) ? 1 : 0), 0);
  const suggestedDoctors = doctors
    .map((doctor) => ({ doctor, score: score(`${doctor.name} ${doctor.specialty} ${doctor.department ?? ""} ${doctor.city}`) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((item) => item.doctor);
  const suggestedDepartments = departments
    .map((department) => ({ department, score: score(department.name) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((item) => item.department);
  const context = JSON.stringify({ departments: departments.slice(0, 20), verifiedDoctors: doctors.slice(0, 20) });
  let response: Response;
  try {
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.geminiModel)}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": env.geminiApiKey },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: `You are the CareSync health information assistant. Give cautious, plain-language general information. Do not diagnose, prescribe medication, claim certainty, or tell users to delay care. Ask them to consult a licensed clinician for personal medical decisions. If symptoms could be an emergency, clearly tell them to contact local emergency services immediately. Start health-related replies with one brief, natural acknowledgment of the patient's feeling or concern; avoid repeating the same formulaic opening, and do not begin every reply with a routine apology. Continue the current conversation instead of responding as if each message is a new chat. For platform questions about booking, payment, account access, or using CareSync, answer the platform question directly and do not add specialist or department suggestions; never recommend General Medicine for those questions. Platform facts: patients can browse verified doctors and available appointment slots, choose a slot, and complete payment through SSLCommerz to confirm a booking; the consultation fee is shown with the slot. For actual health concerns or symptoms, end with exactly these two clearly labeled lines: Specialist or department: [doctor name and department, or a relevant department] and Other suggestion: [one safe, practical next step]. Use only a specialist or department present in the directory context, prefer an appropriate verified doctor when one matches, and never invent availability. If no relevant directory option exists, say so on the first line. The second line should give one practical, safe next step and must repeat emergency guidance when symptoms suggest an emergency. Directory context: ${context}` }],
        },
        contents: messages.map((message) => ({ role: message.role, parts: [{ text: message.content }] })),
        generationConfig: {
          maxOutputTokens: 700,
          thinkingConfig: { thinkingLevel: "LOW" },
        },
      }),
      signal: AbortSignal.timeout(60000),
    });
  } catch (error) {
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new ApiError(504, "The AI assistant took too long to respond. Please try again.");
    }
    throw new ApiError(503, "The AI assistant is temporarily unavailable.");
  }
  if (!response.ok) throw new ApiError(503, "The AI assistant is temporarily unavailable.");
  const data: unknown = await response.json();
  if (!data || typeof data !== "object" || !("candidates" in data) || !Array.isArray(data.candidates)) {
    throw new ApiError(502, "The AI assistant returned an invalid response.");
  }
  const candidate = data.candidates[0] as { content?: { parts?: Array<{ text?: string }> } } | undefined;
  const answer = candidate?.content?.parts?.map((part) => part.text ?? "").join("").trim();
  if (!answer) throw new ApiError(502, "The AI assistant returned an empty response.");
  return { answer, suggestions: { departments: suggestedDepartments, doctors: suggestedDoctors }, disclaimer: medicalDisclaimer };
}
