import {
    RevisionTableData,
    RevisionTableRecord,
    EXAMPLE_REVISION_RECORDS,
} from "@/app/types/revisionTable"
import { PersonFromRevisionDocument } from "@/app/types/models"

/**
 * Извлекает и парсит структурированные данные ревизской сказки из ответа ИИ.
 */
export function parseRevisionTranscription(text: string | null | undefined): RevisionTableData | null {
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
            const normalized = normalizeRevisionData(parsed)
            if (normalized && normalized.records.length > 0) {
                return normalized
            }
        } catch (e) {
            console.debug("Failed to parse revision JSON codeblock:", e)
        }
    }

    // 2. Попытка распарсить текст целиком как JSON
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
        try {
            const parsed = JSON.parse(trimmed)
            const normalized = normalizeRevisionData(parsed)
            if (normalized && normalized.records.length > 0) {
                return normalized
            }
        } catch (e) {
            console.debug("Failed to parse raw text as revision JSON:", e)
        }
    }

    // 3. Эвристический парсинг строк
    return parseRevisionHeuristic(trimmed)
}

function normalizeRevisionData(raw: any): RevisionTableData | null {
    if (!raw || typeof raw !== "object") return null

    const rawRecords = Array.isArray(raw.records)
        ? raw.records
        : Array.isArray(raw.people)
            ? raw.people
            : []

    if (rawRecords.length === 0) return null

    const records: RevisionTableRecord[] = rawRecords.map((r: any, idx: number) => {
        const id = r.id || idx + 1
        const currentHousehold = String(r.currentHousehold || r.household || r.currentNumber || "").trim()
        const previousHousehold = String(r.previousHousehold || r.previousNumber || r.number || "").trim()
        const personInfo = String(r.personInfo || r.fullName || r.name || "").trim()

        let gender: "MALE" | "FEMALE" = "MALE"
        if (r.gender) {
            const g = String(r.gender).toUpperCase()
            gender = g.startsWith("F") || g.includes("ЖЕН") ? "FEMALE" : "MALE"
        } else if (r.femaleCurrentAge || /жена|дочь|мать|сестра|сноха/i.test(personInfo)) {
            gender = "FEMALE"
        }

        let firstName = String(r.firstName || "").trim()
        let lastName = String(r.lastName || "").trim()
        let middleName = String(r.middleName || "").trim()

        if ((!firstName || !lastName) && personInfo) {
            const nameParts = extractNamesFromRevisionText(personInfo)
            if (!firstName) firstName = nameParts.firstName
            if (!lastName) lastName = nameParts.lastName
            if (!middleName) middleName = nameParts.middleName
        }

        const departureInfo = String(r.departureInfo || "").trim()
        let departureYear = String(r.departureYear || "").trim()
        let departureReason = String(r.departureReason || "").trim()

        if (!departureReason && departureInfo) {
            departureReason = departureInfo
            const yearM = departureInfo.match(/(\d{4})/)
            if (yearM && !departureYear) {
                departureYear = yearM[1]
            }
        }

        return {
            id,
            currentHousehold,
            previousHousehold,
            personInfo,
            firstName,
            lastName,
            middleName,
            gender,
            familyStatus: String(r.familyStatus || (gender === "MALE" ? "глава семьи" : "жена")).trim(),
            socialStatus: String(r.socialStatus || "помещичьи крестьяне").trim(),
            previousAge: String(r.previousAge || "").trim(),
            departureInfo,
            departureYear,
            departureReason,
            currentAge: String(r.currentAge || "").trim(),
            femaleCurrentAge: String(r.femaleCurrentAge || (gender === "FEMALE" ? r.currentAge || "" : "")).trim(),
            notes: String(r.notes || "").trim(),
        }
    })

    return {
        documentTitle: String(raw.documentTitle || "Ревизская сказка").trim(),
        revisionNumber: String(raw.revisionNumber || "10").trim(),
        year: raw.year ? String(raw.year) : "1858",
        province: raw.province ? String(raw.province).trim() : undefined,
        uyezd: raw.uyezd ? String(raw.uyezd).trim() : undefined,
        volost: raw.volost ? String(raw.volost).trim() : undefined,
        place: raw.place ? String(raw.place).trim() : undefined,
        landowner: raw.landowner ? String(raw.landowner).trim() : undefined,
        records,
    }
}

function extractNamesFromRevisionText(text: string): { firstName: string; lastName: string; middleName: string } {
    const cleaned = text
        .replace(/^(его же|его|ее|у него|у ней|тот же)\s+/i, "")
        .replace(/^(жена его|сын его|второй сын|третий сын|брат его|дочь его|сноха его):?\s+/i, "")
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

function parseRevisionHeuristic(text: string): RevisionTableData | null {
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean)
    const records: RevisionTableRecord[] = []
    let currentHousehold = "1"
    let currentLastName = ""

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i]
        const householdMatch = line.match(/(?:семь[яи]|двор|№)\s*(\d+)/i)
        if (householdMatch) {
            currentHousehold = householdMatch[1]
        }

        const personMatch = line.match(/([А-ЯЁ][а-яё]+)\s+([А-ЯЁ][а-яё]+)/)
        if (personMatch) {
            const isFemale = /жена|дочь|девица|женск|мать|сестра/i.test(line)
            const nameParts = extractNamesFromRevisionText(line)

            if (nameParts.lastName) {
                currentLastName = nameParts.lastName
            } else if (!nameParts.lastName && currentLastName) {
                nameParts.lastName = currentLastName
            }

            const numbers = line.match(/\b\d{1,2}\b/g)
            let prevAge = ""
            let currAge = ""
            if (numbers && numbers.length >= 2) {
                prevAge = numbers[0]
                currAge = numbers[1]
            } else if (numbers && numbers.length === 1) {
                currAge = numbers[0]
            }

            const isDead = /умер|помер|сконча/i.test(line)
            const isRecruit = /рекрут|служеб/i.test(line)

            records.push({
                id: records.length + 1,
                currentHousehold,
                previousHousehold: currentHousehold,
                personInfo: line,
                firstName: nameParts.firstName,
                lastName: nameParts.lastName,
                middleName: nameParts.middleName,
                gender: isFemale ? "FEMALE" : "MALE",
                familyStatus: isFemale ? "жена" : "глава семьи",
                socialStatus: "помещичьи крестьяне",
                previousAge: prevAge,
                departureInfo: isDead ? "Умер" : isRecruit ? "Отдан в рекруты" : "",
                departureYear: "",
                departureReason: isDead ? "умер" : isRecruit ? "рекрут" : "",
                currentAge: isDead || isRecruit ? "" : currAge,
                femaleCurrentAge: isFemale ? currAge : "",
            })
        }
    }

    if (records.length === 0) return null

    return {
        documentTitle: "Ревизская сказка",
        revisionNumber: "10",
        year: "1858",
        records,
    }
}

/**
 * Конвертирует строку таблицы ревизской сказки в формат PersonFromRevisionDocument для формы
 */
export function convertRevisionRecordToPerson(record: RevisionTableRecord): PersonFromRevisionDocument {
    const prevAgeNum = parseInt(record.previousAge, 10)
    const currAgeNum = parseInt(record.gender === "FEMALE" ? record.femaleCurrentAge || record.currentAge : record.currentAge, 10)
    const depYearNum = parseInt(record.departureYear, 10)
    const prevHouseNum = parseInt(record.previousHousehold, 10)

    return {
        idDate: Date.now() + Math.floor(Math.random() * 100000),
        firstName: record.firstName || "",
        lastName: record.lastName || "",
        middleName: record.middleName || "",
        gender: record.gender || "MALE",
        household: record.currentHousehold || "",
        number: !isNaN(prevHouseNum) ? prevHouseNum : undefined,
        previousAge: !isNaN(prevAgeNum) ? (prevAgeNum as any) : undefined,
        currentAge: !isNaN(currAgeNum) ? (currAgeNum as any) : undefined,
        departureYear: !isNaN(depYearNum) ? (depYearNum as any) : undefined,
        departureReason: record.departureReason || record.departureInfo || undefined,
        familyStatus: record.familyStatus ? { id: undefined, familyStatus: record.familyStatus } : null,
        socialStatus: record.socialStatus ? { id: undefined, socialStatus: record.socialStatus } : null,
        image: "",
        imageDescription: record.personInfo || "",
    }
}
