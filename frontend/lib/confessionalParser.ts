import {
    ConfessionalTableData,
    ConfessionalTableRecord,
    EXAMPLE_CONFESSIONAL_RECORDS,
} from "@/app/types/confessionalTable"
import { PersonFromConfessionalDocument, FuzzyDate } from "@/app/types/models"

/**
 * Извлекает и парсит структурированные данные исповедной ведомости из ответа ИИ.
 */
export function parseConfessionalTranscription(text: string | null | undefined): ConfessionalTableData | null {
    if (!text || typeof text !== "string") {
        return null
    }

    const trimmed = text.trim()
    if (!trimmed) return null

    // 1. Поиск блока ```json ... ```
    const jsonMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/)
    if (jsonMatch && jsonMatch[1]) {
        try {
            const parsed = JSON.parse(jsonMatch[1])
            const normalized = normalizeConfessionalData(parsed)
            if (normalized && normalized.records.length > 0) {
                return normalized
            }
        } catch (e) {
            console.debug("Failed to parse confessional JSON codeblock:", e)
        }
    }

    // 2. Попытка распарсить текст целиком как JSON
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
        try {
            const parsed = JSON.parse(trimmed)
            const normalized = normalizeConfessionalData(parsed)
            if (normalized && normalized.records.length > 0) {
                return normalized
            }
        } catch (e) {
            console.debug("Failed to parse raw text as confessional JSON:", e)
        }
    }

    // 3. Эвристический парсинг строк
    return parseConfessionalHeuristic(trimmed)
}

function normalizeConfessionalData(raw: any): ConfessionalTableData | null {
    if (!raw || typeof raw !== "object") return null

    const rawRecords = Array.isArray(raw.records)
        ? raw.records
        : Array.isArray(raw.people)
            ? raw.people
            : []

    if (rawRecords.length === 0) return null

    const records: ConfessionalTableRecord[] = rawRecords.map((r: any, idx: number) => {
        const id = r.id || idx + 1
        const householdNumber = String(r.householdNumber || r.household || r.house || "").trim()
        const maleNumber = String(r.maleNumber || "").trim()
        const femaleNumber = String(r.femaleNumber || "").trim()
        const personInfo = String(r.personInfo || r.fullName || r.name || "").trim()
        
        let gender: "MALE" | "FEMALE" = "MALE"
        if (r.gender) {
            const g = String(r.gender).toUpperCase()
            gender = g.startsWith("F") || g.includes("ЖЕН") ? "FEMALE" : "MALE"
        } else if (femaleNumber || r.femaleAge) {
            gender = "FEMALE"
        }

        let firstName = String(r.firstName || "").trim()
        let lastName = String(r.lastName || "").trim()
        let middleName = String(r.middleName || "").trim()

        if ((!firstName || !lastName) && personInfo) {
            const nameParts = extractNamesFromText(personInfo)
            if (!firstName) firstName = nameParts.firstName
            if (!lastName) lastName = nameParts.lastName
            if (!middleName) middleName = nameParts.middleName
        }

        return {
            id,
            householdNumber,
            maleNumber,
            femaleNumber,
            personInfo,
            firstName,
            lastName,
            middleName,
            gender,
            familyStatus: String(r.familyStatus || (gender === "MALE" ? "глава семьи" : "жена")).trim(),
            socialStatus: String(r.socialStatus || "крестьяне").trim(),
            maleAge: String(r.maleAge || (gender === "MALE" ? r.age || "" : "")).trim(),
            femaleAge: String(r.femaleAge || (gender === "FEMALE" ? r.age || "" : "")).trim(),
            confessedAndCommuned: String(r.confessedAndCommuned || (r.confessed ? "был" : "")).trim(),
            confessedOnly: String(r.confessedOnly || "").trim(),
            notConfessed: String(r.notConfessed || "").trim(),
            notes: String(r.notes || "").trim(),
        }
    })

    return {
        documentTitle: String(raw.documentTitle || "Исповедная ведомость").trim(),
        year: raw.year ? String(raw.year) : "1860",
        parish: raw.parish ? String(raw.parish).trim() : undefined,
        settlement: raw.settlement ? String(raw.settlement).trim() : undefined,
        diocese: raw.diocese ? String(raw.diocese).trim() : undefined,
        records,
    }
}

function extractNamesFromText(text: string): { firstName: string; lastName: string; middleName: string } {
    const cleaned = text
        .replace(/^(священник|дьякон|диакон|псаломщик|крестьянин|мещанин|купец|дворянин|унтер-офицер|отставной)\s+/i, "")
        .replace(/^(жена его|сын его|дочь его|брат его|сноха его|дети их:?)\s+/i, "")
        .trim()

    const words = cleaned.split(/\s+/).filter((w) => /^[А-ЯЁ][а-яё]+/.test(w))

    if (words.length >= 3) {
        return { firstName: words[0], middleName: words[1], lastName: words[2] }
    } else if (words.length === 2) {
        return { firstName: words[0], lastName: words[1], middleName: "" }
    } else if (words.length === 1) {
        return { firstName: words[0], lastName: "", middleName: "" }
    }

    return { firstName: "", lastName: "", middleName: "" }
}

function parseConfessionalHeuristic(text: string): ConfessionalTableData | null {
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean)
    const records: ConfessionalTableRecord[] = []
    let currentHousehold = "1"
    let currentLastName = ""

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i]
        const householdMatch = line.match(/(?:двор|дом)\s*(?:№|N)?\s*(\d+)/i)
        if (householdMatch) {
            currentHousehold = householdMatch[1]
        }

        const personMatch = line.match(/(?:([А-ЯЁ][а-яё]+)\s+([А-ЯЁ][а-яё]+)(?:\s+([А-ЯЁ][а-яё]+))?)/)
        if (personMatch) {
            const ageMatch = line.match(/(\d{1,3})\s*(?:лет|года|г\.)/i)
            const isFemale = /жена|дочь|девица|женск|мать|сестра/i.test(line)
            const nameParts = extractNamesFromText(line)

            if (nameParts.lastName) {
                currentLastName = nameParts.lastName
            } else if (!nameParts.lastName && currentLastName) {
                nameParts.lastName = currentLastName
            }

            records.push({
                id: records.length + 1,
                householdNumber: currentHousehold,
                maleNumber: !isFemale ? String(records.length + 1) : "",
                femaleNumber: isFemale ? String(records.length + 1) : "",
                personInfo: line,
                firstName: nameParts.firstName,
                lastName: nameParts.lastName,
                middleName: nameParts.middleName,
                gender: isFemale ? "FEMALE" : "MALE",
                familyStatus: isFemale ? "жена" : "глава семьи",
                socialStatus: "крестьяне",
                maleAge: !isFemale && ageMatch ? ageMatch[1] : "",
                femaleAge: isFemale && ageMatch ? ageMatch[1] : "",
                confessedAndCommuned: /были|был|была/i.test(line) ? (isFemale ? "была" : "был") : "",
                confessedOnly: "",
                notConfessed: /не был|малолетств/i.test(line) ? "не был по малолетству" : "",
            })
        }
    }

    if (records.length === 0) return null

    return {
        documentTitle: "Исповедная ведомость",
        year: "1860",
        records,
    }
}

/**
 * Конвертирует строку таблицы исповедной росписи в формат PersonFromConfessionalDocument для формы
 */
export function convertConfessionalRecordToPerson(
    record: ConfessionalTableRecord,
    documentYear?: string | number
): PersonFromConfessionalDocument {
    const ageNum = parseInt(record.gender === "MALE" ? record.maleAge : record.femaleAge, 10)
    const docYearNum = documentYear ? Number(documentYear) : undefined

    let birthDate: FuzzyDate | null = null
    if (!isNaN(ageNum) && ageNum > 0 && docYearNum && !isNaN(docYearNum)) {
        birthDate = {
            year: docYearNum - ageNum,
        }
    }

    return {
        idDate: Date.now() + Math.floor(Math.random() * 100000),
        firstName: record.firstName || "",
        lastName: record.lastName || "",
        middleName: record.middleName || "",
        gender: record.gender || "MALE",
        household: record.householdNumber || "",
        familyStatus: record.familyStatus ? { id: undefined, familyStatus: record.familyStatus } : null,
        socialStatus: record.socialStatus ? { id: undefined, socialStatus: record.socialStatus } : null,
        birthDate,
        deathDate: null,
        image: "",
        imageDescription: record.personInfo || "",
    }
}
