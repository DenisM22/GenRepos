import {
    MetricTableData,
    MetricTableRecord,
    MetricBirthRecord,
    MetricMarriageRecord,
    MetricDeathRecord,
    MetricRecordType,
    EXAMPLE_BIRTH_RECORDS,
    EXAMPLE_MARRIAGE_RECORDS,
    EXAMPLE_DEATH_RECORDS,
} from "@/app/types/metricTable"
import { BirthRecord, MarriageRecord, DeathRecord } from "@/app/types/models"

/**
 * Автоматически определяет тип записи метрической книги:
 * "births" (О родившихся), "marriages" (О бракосочетавшихся), "deaths" (О умерших)
 */
export function detectMetricRecordType(data?: any, rawText?: string): MetricRecordType {
    if (data && typeof data === "object") {
        const explicitType = String(data.recordType || data.type || "").toLowerCase().trim()
        if (explicitType === "births" || explicitType === "birth" || explicitType === "родившиеся") return "births"
        if (explicitType === "marriages" || explicitType === "marriage" || explicitType === "бракосочетавшиеся" || explicitType === "браки") return "marriages"
        if (explicitType === "deaths" || explicitType === "death" || explicitType === "умершие" || explicitType === "смерти") return "deaths"

        const part = String(data.part || data.documentTitle || "").toLowerCase()
        if (part.includes("бракосочетан") || part.includes("брак") || part.includes("жених") || part.includes("венец") || part.includes("часть вторая")) {
            return "marriages"
        }
        if (part.includes("умерш") || part.includes("смерт") || part.includes("погребен") || part.includes("часть третья")) {
            return "deaths"
        }
        if (part.includes("родивш") || part.includes("рожден") || part.includes("крещен") || part.includes("часть первая")) {
            return "births"
        }

        const sample = Array.isArray(data.records) && data.records[0] ? data.records[0] : null
        if (sample && typeof sample === "object") {
            if ("groomInfo" in sample || "brideInfo" in sample || "marriageNumber" in sample || "groomAge" in sample || "marriageDay" in sample) {
                return "marriages"
            }
            if ("deathCause" in sample || "deceasedInfo" in sample || "burialDay" in sample || "confessorPriest" in sample || "burialPriest" in sample) {
                return "deaths"
            }
            if ("baptismDay" in sample || "parents" in sample || "godparents" in sample || "maleNumber" in sample) {
                return "births"
            }
        }
    }

    if (rawText) {
        const lower = rawText.toLowerCase()
        if (lower.includes("бракосочетан") || lower.includes("счет браков") || lower.includes("лета жениха") || lower.includes("поручител")) {
            return "marriages"
        }
        if (lower.includes("счет умерших") || lower.includes("от чего умер") || lower.includes("кто исповедывал") || lower.includes("где погребены")) {
            return "deaths"
        }
        if (lower.includes("счет родившихся") || lower.includes("восприемник") || lower.includes("крещения") || lower.includes("родителей")) {
            return "births"
        }
    }

    return "births"
}

/**
 * Извлекает и парсит структурированные данные метрической книги из ответа ИИ.
 * Распознает тип документа (рождения, браки, смерти) и возвращает нормализованный MetricTableData.
 */
export function parseMetricTranscription(text: string | null | undefined): MetricTableData | null {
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
            const normalized = normalizeParsedData(parsed, trimmed)
            if (normalized && normalized.records.length > 0) {
                return normalized
            }
        } catch (e) {
            console.debug("Failed to parse JSON codeblock:", e)
        }
    }

    // 2. Попытка распарсить текст целиком как JSON
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
        try {
            const parsed = JSON.parse(trimmed)
            const normalized = normalizeParsedData(parsed, trimmed)
            if (normalized && normalized.records.length > 0) {
                return normalized
            }
        } catch (e) {
            console.debug("Failed to parse full string as JSON:", e)
        }
    }

    // 3. Поиск любого валидного JSON объекта с "records" внутри текста
    const recordBlockMatch = trimmed.match(/\{[\s\S]*"records"\s*:\s*\[[\s\S]*?\][\s\S]*\}/)
    if (recordBlockMatch) {
        try {
            const parsed = JSON.parse(recordBlockMatch[0])
            const normalized = normalizeParsedData(parsed, trimmed)
            if (normalized && normalized.records.length > 0) {
                return normalized
            }
        } catch (e) {
            console.debug("Failed to parse regex record block JSON:", e)
        }
    }

    // 4. Поиск Markdown-таблицы
    const markdownTableData = parseMarkdownTable(trimmed)
    if (markdownTableData && markdownTableData.records.length > 0) {
        return markdownTableData
    }

    return null
}

function normalizeParsedData(data: any, rawText?: string): MetricTableData | null {
    if (!data) return null

    const recordType = detectMetricRecordType(data, rawText)

    const rawRecords = Array.isArray(data.records)
        ? data.records
        : Array.isArray(data.birthRecords)
        ? data.birthRecords
        : Array.isArray(data.marriageRecords)
        ? data.marriageRecords
        : Array.isArray(data.deathRecords)
        ? data.deathRecords
        : Array.isArray(data)
        ? data
        : null

    if (!rawRecords || rawRecords.length === 0) {
        return null
    }

    if (recordType === "marriages") {
        const records: MetricMarriageRecord[] = rawRecords.map((item: any, index: number) => ({
            id: item.id || index + 1,
            marriageNumber: String(item.marriageNumber ?? item.number ?? item.no ?? index + 1).trim(),
            month: String(item.month ?? item.monthName ?? "").trim(),
            marriageDay: String(item.marriageDay ?? item.day ?? item.date ?? "").trim(),
            marriageDayText: item.marriageDayText ? String(item.marriageDayText).trim() : undefined,
            groomInfo: String(item.groomInfo ?? item.groom ?? item.groomName ?? "").trim(),
            groomLastName: item.groomLastName ? String(item.groomLastName).trim() : undefined,
            groomFirstName: item.groomFirstName ? String(item.groomFirstName).trim() : undefined,
            groomMiddleName: item.groomMiddleName ? String(item.groomMiddleName).trim() : undefined,
            groomAge: String(item.groomAge ?? item.groom_age ?? "").trim(),
            groomSocialStatus: item.groomSocialStatus ? String(item.groomSocialStatus).trim() : undefined,
            groomPlace: item.groomPlace ? String(item.groomPlace).trim() : undefined,
            groomMarriageNumber: item.groomMarriageNumber ? String(item.groomMarriageNumber).trim() : undefined,
            groomFatherFirstName: item.groomFatherFirstName ? String(item.groomFatherFirstName).trim() : undefined,
            groomFatherLastName: item.groomFatherLastName ? String(item.groomFatherLastName).trim() : undefined,
            groomFatherMiddleName: item.groomFatherMiddleName ? String(item.groomFatherMiddleName).trim() : undefined,
            brideInfo: String(item.brideInfo ?? item.bride ?? item.brideName ?? "").trim(),
            brideLastName: item.brideLastName ? String(item.brideLastName).trim() : undefined,
            brideFirstName: item.brideFirstName ? String(item.brideFirstName).trim() : undefined,
            brideMiddleName: item.brideMiddleName ? String(item.brideMiddleName).trim() : undefined,
            brideAge: String(item.brideAge ?? item.bride_age ?? "").trim(),
            brideSocialStatus: item.brideSocialStatus ? String(item.brideSocialStatus).trim() : undefined,
            bridePlace: item.bridePlace ? String(item.bridePlace).trim() : undefined,
            brideMarriageNumber: item.brideMarriageNumber ? String(item.brideMarriageNumber).trim() : undefined,
            brideFatherFirstName: item.brideFatherFirstName ? String(item.brideFatherFirstName).trim() : undefined,
            brideFatherLastName: item.brideFatherLastName ? String(item.brideFatherLastName).trim() : undefined,
            brideFatherMiddleName: item.brideFatherMiddleName ? String(item.brideFatherMiddleName).trim() : undefined,
            priest: String(item.priest ?? item.clergy ?? "").trim(),
            guarantors: String(item.guarantors ?? item.witnesses ?? item.bondsmen ?? "").trim(),
            groomGuarantors: item.groomGuarantors ? String(item.groomGuarantors).trim() : undefined,
            brideGuarantors: item.brideGuarantors ? String(item.brideGuarantors).trim() : undefined,
            witnesses: String(item.signatures ?? item.witnesses ?? "").trim(),
        }))

        return {
            recordType: "marriages",
            documentTitle: data.documentTitle || "Метрическая книга, Часть вторая, о бракосочетавшихся",
            year: data.year || "",
            part: data.part || "Часть вторая, о бракосочетавшихся",
            parish: data.parish || "",
            records,
            marriageRecords: records,
        }
    }

    if (recordType === "deaths") {
        const records: MetricDeathRecord[] = rawRecords.map((item: any, index: number) => {
            const maleNumber = String(item.maleNumber ?? item.maleNo ?? "").trim()
            const femaleNumber = String(item.femaleNumber ?? item.femaleNo ?? "").trim()
            const age = String(item.age ?? item.maleAge ?? item.femaleAge ?? "").trim()
            return {
                id: item.id || index + 1,
                maleNumber,
                femaleNumber,
                month: String(item.month ?? "").trim(),
                deathDay: String(item.deathDay ?? item.dayOfDeath ?? item.deathDate ?? "").trim(),
                deathDayText: item.deathDayText ? String(item.deathDayText).trim() : undefined,
                burialDay: String(item.burialDay ?? item.dayOfBurial ?? item.burialDate ?? "").trim(),
                burialDayText: item.burialDayText ? String(item.burialDayText).trim() : undefined,
                deceasedInfo: String(item.deceasedInfo ?? item.name ?? item.fullName ?? "").trim(),
                lastName: item.lastName ? String(item.lastName).trim() : undefined,
                firstName: item.firstName ? String(item.firstName).trim() : undefined,
                middleName: item.middleName ? String(item.middleName).trim() : undefined,
                gender: item.gender || (femaleNumber ? "FEMALE" : "MALE"),
                age,
                maleAge: String(item.maleAge ?? (maleNumber ? age : "")).trim(),
                femaleAge: String(item.femaleAge ?? (femaleNumber ? age : "")).trim(),
                socialStatus: item.socialStatus ? String(item.socialStatus).trim() : undefined,
                place: item.place ? String(item.place).trim() : undefined,
                deathCause: String(item.deathCause ?? item.cause ?? "").trim(),
                confessorPriest: String(item.confessorPriest ?? item.confessor ?? "").trim(),
                burialPriest: String(item.burialPriest ?? item.priest ?? "").trim(),
                burialPlace: String(item.burialPlace ?? item.cemetery ?? "").trim(),
                witnesses: String(item.witnesses ?? item.signatures ?? "").trim(),
            }
        })

        return {
            recordType: "deaths",
            documentTitle: data.documentTitle || "Метрическая книга, Часть третья, о умерших",
            year: data.year || "",
            part: data.part || "Часть третья, о умерших",
            parish: data.parish || "",
            records,
            deathRecords: records,
        }
    }

    // По умолчанию births (О родившихся)
    const records: MetricTableRecord[] = rawRecords.map((item: any, index: number) => {
        const maleNumber = String(item.maleNumber ?? item.maleNo ?? item.male_number ?? "").trim()
        const femaleNumber = String(item.femaleNumber ?? item.femaleNo ?? item.female_number ?? "").trim()
        const month = String(item.month ?? item.monthName ?? "").trim()
        const birthDay = String(item.birthDay ?? item.birthDate ?? item.dayOfBirth ?? "").trim()
        const birthDayText = item.birthDayText ? String(item.birthDayText).trim() : undefined
        const baptismDay = String(item.baptismDay ?? item.baptismDate ?? item.dayOfBaptism ?? "").trim()
        const baptismDayText = item.baptismDayText ? String(item.baptismDayText).trim() : undefined
        const name = String(item.name ?? item.newbornName ?? item.childName ?? "").trim()
        const parents = String(item.parents ?? item.parentsInfo ?? item.parentsText ?? "").trim()
        const godparents = String(item.godparents ?? item.godparentInfo ?? "").trim()
        const priest = String(item.priest ?? item.clergy ?? "").trim()
        const witnesses = String(item.witnesses ?? item.signatures ?? "").trim()

        return {
            id: item.id || index + 1,
            maleNumber,
            femaleNumber,
            month,
            birthDay,
            birthDayText,
            baptismDay,
            baptismDayText,
            name,
            parents,
            godparents,
            priest,
            witnesses,
            fatherLastName: item.fatherLastName ? String(item.fatherLastName).trim() : undefined,
            fatherFirstName: item.fatherFirstName ? String(item.fatherFirstName).trim() : undefined,
            fatherMiddleName: item.fatherMiddleName ? String(item.fatherMiddleName).trim() : undefined,
            motherFirstName: item.motherFirstName ? String(item.motherFirstName).trim() : undefined,
            motherMiddleName: item.motherMiddleName ? String(item.motherMiddleName).trim() : undefined,
            godparentLastName: item.godparentLastName ? String(item.godparentLastName).trim() : undefined,
            godparentFirstName: item.godparentFirstName ? String(item.godparentFirstName).trim() : undefined,
            godparentMiddleName: item.godparentMiddleName ? String(item.godparentMiddleName).trim() : undefined,
            placeName: item.place ? String(item.place).trim() : undefined,
        }
    })

    return {
        recordType: "births",
        documentTitle: data.documentTitle || "Метрическая книга, Часть первая, о родившихся",
        year: data.year || "",
        part: data.part || "Часть первая, о родившихся",
        parish: data.parish || "",
        records,
        birthRecords: records,
    }
}

/**
 * Парсер таблиц Markdown
 */
function parseMarkdownTable(text: string): MetricTableData | null {
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean)
    const tableLines = lines.filter((l) => l.startsWith("|") && l.endsWith("|"))

    if (tableLines.length < 3) return null

    const recordType = detectMetricRecordType(undefined, text)

    const header = tableLines[0].split("|").map((c) => c.trim()).filter(Boolean)
    const dataRows = tableLines.slice(2)

    if (recordType === "marriages") {
        const records: MetricMarriageRecord[] = dataRows.map((row, idx) => {
            const cells = row.split("|").map((c) => c.trim()).filter(Boolean)
            return {
                id: idx + 1,
                marriageNumber: cells[0] || String(idx + 1),
                month: cells[1] || "",
                marriageDay: cells[2] || "",
                groomInfo: cells[3] || "",
                groomAge: cells[4] || "",
                brideInfo: cells[5] || "",
                brideAge: cells[6] || "",
                priest: cells[7] || "",
                guarantors: cells[8] || "",
                witnesses: cells[9] || "",
            }
        })
        return {
            recordType: "marriages",
            documentTitle: "Метрическая книга, Часть вторая, о бракосочетавшихся",
            records,
            marriageRecords: records,
        }
    }

    if (recordType === "deaths") {
        const records: MetricDeathRecord[] = dataRows.map((row, idx) => {
            const cells = row.split("|").map((c) => c.trim()).filter(Boolean)
            return {
                id: idx + 1,
                maleNumber: cells[0] || "",
                femaleNumber: cells[1] || "",
                month: cells[2] || "",
                deathDay: cells[3] || "",
                burialDay: cells[4] || "",
                deceasedInfo: cells[5] || "",
                age: cells[6] || "",
                deathCause: cells[7] || "",
                confessorPriest: cells[8] || "",
                burialPriest: cells[9] || "",
                burialPlace: cells[10] || "",
                witnesses: "",
            }
        })
        return {
            recordType: "deaths",
            documentTitle: "Метрическая книга, Часть третья, о умерших",
            records,
            deathRecords: records,
        }
    }

    const records: MetricTableRecord[] = dataRows.map((row, idx) => {
        const cells = row.split("|").map((c) => c.trim()).filter(Boolean)
        return {
            id: idx + 1,
            maleNumber: cells[0] || "",
            femaleNumber: cells[1] || "",
            month: cells[2] || "",
            birthDay: cells[3] || "",
            baptismDay: cells[4] || "",
            name: cells[5] || "",
            parents: cells[6] || "",
            godparents: cells[7] || "",
            priest: cells[8] || "",
            witnesses: cells[9] || "",
        }
    })

    return {
        recordType: "births",
        documentTitle: "Метрическая книга, Часть первая, о родившихся",
        records,
        birthRecords: records,
    }
}

/**
 * 1. Конвертер таблицы родившихся в модель BirthRecord
 */
export function convertTableRecordToBirthRecord(
    record: MetricTableRecord,
    documentYear?: string | number
): BirthRecord {
    let fatherLastName = record.fatherLastName || ""
    let fatherFirstName = record.fatherFirstName || ""
    let fatherMiddleName = record.fatherMiddleName || ""
    let motherFirstName = record.motherFirstName || ""
    let motherMiddleName = record.motherMiddleName || ""

    if (!fatherFirstName && record.parents) {
        const wifeMatch = record.parents.match(/законная\s+жена\s+(?:его\s+)?([А-ЯЁ][а-яё]+)\s+([А-ЯЁ][а-яё]+)?/i)
        if (wifeMatch) {
            motherFirstName = wifeMatch[1] || ""
            motherMiddleName = wifeMatch[2] || ""
        }
    }

    let exactDateStr = ""
    if (record.birthDay && record.month) {
        const yearPart = documentYear ? ` ${documentYear}` : ""
        exactDateStr = `${record.birthDay} ${record.month}${yearPart}`.trim()
    } else if (record.birthDay) {
        exactDateStr = record.birthDay
    }

    return {
        idDate: Date.now() + Math.floor(Math.random() * 100000),
        newbornName: record.name,
        birthDate: exactDateStr
            ? {
                  description: "Точная",
                  exactDate: exactDateStr,
              }
            : undefined,
        fatherFirstName: fatherFirstName || undefined,
        fatherLastName: fatherLastName || undefined,
        fatherMiddleName: fatherMiddleName || undefined,
        motherFirstName: motherFirstName || undefined,
        motherMiddleName: motherMiddleName || undefined,
        godparentFirstName: record.godparentFirstName || undefined,
        godparentLastName: record.godparentLastName || undefined,
        godparentMiddleName: record.godparentMiddleName || undefined,
        imageDescription: [
            record.maleNumber ? `Счет муж.: №${record.maleNumber}` : null,
            record.femaleNumber ? `Счет жен.: №${record.femaleNumber}` : null,
            record.baptismDay ? `День крещения: ${record.baptismDay}` : null,
            record.parents ? `Родители: ${record.parents}` : null,
            record.godparents ? `Восприемники: ${record.godparents}` : null,
            record.priest ? `Совершал таинство: ${record.priest}` : null,
        ]
            .filter(Boolean)
            .join(" | "),
    }
}

/**
 * 2. Конвертер таблицы бракосочетавшихся в модель MarriageRecord
 */
export function convertTableRecordToMarriageRecord(
    record: MetricMarriageRecord,
    documentYear?: string | number
): MarriageRecord {
    let exactDateStr = ""
    if (record.marriageDay && record.month) {
        const yearPart = documentYear ? ` ${documentYear}` : ""
        exactDateStr = `${record.marriageDay} ${record.month}${yearPart}`.trim()
    } else if (record.marriageDay) {
        exactDateStr = record.marriageDay
    }

    const groomAgeNum = parseInt(record.groomAge, 10)
    const brideAgeNum = parseInt(record.brideAge, 10)
    const groomMarriageNum = parseInt(record.groomMarriageNumber || "1", 10)
    const brideMarriageNum = parseInt(record.brideMarriageNumber || "1", 10)

    return {
        idDate: Date.now() + Math.floor(Math.random() * 100000),
        marriageDate: exactDateStr
            ? {
                  description: "Точная",
                  exactDate: exactDateStr,
              }
            : undefined,
        groomFirstName: record.groomFirstName || undefined,
        groomLastName: record.groomLastName || undefined,
        groomMiddleName: record.groomMiddleName || undefined,
        groomAge: !isNaN(groomAgeNum) ? groomAgeNum : undefined,
        groomMarriageNumber: !isNaN(groomMarriageNum) ? groomMarriageNum : 1,
        groomPlace: record.groomPlace ? { place: record.groomPlace } : undefined,
        groomSocialStatus: record.groomSocialStatus ? { status: record.groomSocialStatus } : undefined,
        groomFatherFirstName: record.groomFatherFirstName || undefined,
        groomFatherLastName: record.groomFatherLastName || undefined,
        groomFatherMiddleName: record.groomFatherMiddleName || undefined,

        brideFirstName: record.brideFirstName || undefined,
        brideLastName: record.brideLastName || undefined,
        brideMiddleName: record.brideMiddleName || undefined,
        brideAge: !isNaN(brideAgeNum) ? brideAgeNum : undefined,
        brideMarriageNumber: !isNaN(brideMarriageNum) ? brideMarriageNum : 1,
        bridePlace: record.bridePlace ? { place: record.bridePlace } : undefined,
        brideSocialStatus: record.brideSocialStatus ? { status: record.brideSocialStatus } : undefined,
        brideFatherFirstName: record.brideFatherFirstName || undefined,
        brideFatherLastName: record.brideFatherLastName || undefined,
        brideFatherMiddleName: record.brideFatherMiddleName || undefined,

        guarantorRole: record.guarantors ? record.guarantors : undefined,
        imageDescription: [
            record.marriageNumber ? `Брак №${record.marriageNumber}` : null,
            record.groomInfo ? `Жених: ${record.groomInfo}` : null,
            record.brideInfo ? `Невеста: ${record.brideInfo}` : null,
            record.priest ? `Венчал: ${record.priest}` : null,
            record.guarantors ? `Поручители: ${record.guarantors}` : null,
        ]
            .filter(Boolean)
            .join(" | "),
    }
}

/**
 * 3. Конвертер таблицы умерших в модель DeathRecord
 */
export function convertTableRecordToDeathRecord(
    record: MetricDeathRecord,
    documentYear?: string | number
): DeathRecord {
    let exactDateStr = ""
    if (record.deathDay && record.month) {
        const yearPart = documentYear ? ` ${documentYear}` : ""
        exactDateStr = `${record.deathDay} ${record.month}${yearPart}`.trim()
    } else if (record.deathDay) {
        exactDateStr = record.deathDay
    }

    const ageNum = parseInt(record.age || record.maleAge || record.femaleAge || "", 10)

    return {
        idDate: Date.now() + Math.floor(Math.random() * 100000),
        firstName: record.firstName || undefined,
        lastName: record.lastName || undefined,
        middleName: record.middleName || undefined,
        gender: record.gender || (record.femaleNumber ? "FEMALE" : "MALE"),
        age: !isNaN(ageNum) ? ageNum : undefined,
        deathDate: exactDateStr
            ? {
                  description: "Точная",
                  exactDate: exactDateStr,
              }
            : undefined,
        deathCause: record.deathCause || undefined,
        place: record.place ? { place: record.place } : undefined,
        socialStatus: record.socialStatus ? { status: record.socialStatus } : undefined,
        burialPlace: record.burialPlace ? { place: record.burialPlace } : undefined,
        imageDescription: [
            record.maleNumber ? `Счет муж.: №${record.maleNumber}` : null,
            record.femaleNumber ? `Счет жен.: №${record.femaleNumber}` : null,
            record.burialDay ? `День погребения: ${record.burialDay}` : null,
            record.deceasedInfo ? `Умерший: ${record.deceasedInfo}` : null,
            record.deathCause ? `Причина: ${record.deathCause}` : null,
            record.confessorPriest ? `Исповедовал: ${record.confessorPriest}` : null,
            record.burialPriest ? `Погребал: ${record.burialPriest}` : null,
            record.burialPlace ? `Кладбище: ${record.burialPlace}` : null,
        ]
            .filter(Boolean)
            .join(" | "),
    }
}
