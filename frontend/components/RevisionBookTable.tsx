"use client"

import React, { useState, useRef, useEffect } from "react"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import {
    RevisionTableData,
    RevisionTableRecord,
    EXAMPLE_REVISION_RECORDS,
} from "@/app/types/revisionTable"
import {
    BookOpen,
    Copy,
    Check,
    Download,
    Plus,
    Search,
    Trash2,
    ArrowRightCircle,
    ScrollText,
    Users,
    FileSpreadsheet,
    HelpCircle,
    UserCheck,
    UserMinus,
} from "lucide-react"
import { toast } from "@/components/ui/use-toast"

interface RevisionBookTableProps {
    data: RevisionTableData
    onDataChange?: (updated: RevisionTableData) => void
    onTransferToForm?: (data: RevisionTableData) => void
    readOnly?: boolean
    previewImageUrl?: string | null
}

/**
 * Ячейка с быстрым редактированием текста по клику
 */
interface InlineEditCellProps {
    value?: string | number | null
    onSave: (newValue: string) => void
    multiline?: boolean
    placeholder?: string
    className?: string
    inputClassName?: string
    align?: "left" | "center" | "right"
    readOnly?: boolean
    title?: string
}

function InlineEditCell({
    value,
    onSave,
    multiline = false,
    placeholder = "—",
    className = "",
    inputClassName = "",
    align = "left",
    readOnly = false,
    title,
}: InlineEditCellProps) {
    const [isEditing, setIsEditing] = useState(false)
    const [currentValue, setCurrentValue] = useState<string>(value != null ? String(value) : "")
    const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null)

    useEffect(() => {
        setCurrentValue(value != null ? String(value) : "")
    }, [value])

    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus()
            if ("select" in inputRef.current) {
                inputRef.current.select()
            }
        }
    }, [isEditing])

    if (readOnly) {
        return (
            <div className={`text-${align} ${className}`}>
                {value || <span className="text-muted-foreground/50">{placeholder}</span>}
            </div>
        )
    }

    const handleSave = () => {
        setIsEditing(false)
        if (currentValue !== (value != null ? String(value) : "")) {
            onSave(currentValue)
        }
    }

    const handleCancel = () => {
        setIsEditing(false)
        setCurrentValue(value != null ? String(value) : "")
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && (!multiline || e.ctrlKey || e.metaKey)) {
            e.preventDefault()
            handleSave()
        } else if (e.key === "Escape") {
            e.preventDefault()
            handleCancel()
        }
    }

    if (isEditing) {
        if (multiline) {
            return (
                <div className="relative min-w-[200px]">
                    <Textarea
                        ref={inputRef as React.RefObject<HTMLTextAreaElement>}
                        value={currentValue}
                        onChange={(e) => setCurrentValue(e.target.value)}
                        onBlur={handleSave}
                        onKeyDown={handleKeyDown}
                        className={`text-xs p-1.5 min-h-[64px] border-primary focus-visible:ring-1 bg-background resize-y leading-tight ${inputClassName}`}
                    />
                    <div className="absolute right-1 bottom-1 text-[9px] text-muted-foreground/60 pointer-events-none">
                        Ctrl+Enter: сохранить
                    </div>
                </div>
            )
        }

        return (
            <Input
                ref={inputRef as React.RefObject<HTMLInputElement>}
                value={currentValue}
                onChange={(e) => setCurrentValue(e.target.value)}
                onBlur={handleSave}
                onKeyDown={handleKeyDown}
                className={`text-xs h-7 px-1.5 border-primary focus-visible:ring-1 bg-background text-${align} ${inputClassName}`}
            />
        )
    }

    return (
        <div
            onClick={() => setIsEditing(true)}
            title={title || "Нажмите для редактирования"}
            className={`cursor-pointer group relative py-1 px-1.5 rounded transition-colors hover:bg-muted/80 text-${align} ${className}`}
        >
            {value ? (
                <span>{value}</span>
            ) : (
                <span className="text-muted-foreground/40 italic">{placeholder}</span>
            )}
            <span className="hidden group-hover:inline-block absolute right-0.5 top-0.5 text-[10px] text-muted-foreground/50 pointer-events-none">
                ✎
            </span>
        </div>
    )
}

export function RevisionBookTable({
    data,
    onDataChange,
    onTransferToForm,
    readOnly = false,
    previewImageUrl,
}: RevisionBookTableProps) {
    const [searchQuery, setSearchQuery] = useState("")
    const [records, setRecords] = useState<RevisionTableRecord[]>(data.records || [])
    const [copied, setCopied] = useState(false)

    useEffect(() => {
        setRecords(data.records || [])
    }, [data])

    const handleRecordCellChange = (id: string | number, field: keyof RevisionTableRecord, value: string) => {
        const updated = records.map((r) => {
            if (r.id === id) {
                const newRecord = { ...r, [field]: value }
                // Обновляем personInfo при изменении имени или родства
                if (field === "firstName" || field === "lastName" || field === "middleName") {
                    const fName = field === "firstName" ? value : r.firstName
                    const lName = field === "lastName" ? value : r.lastName
                    const mName = field === "middleName" ? value : r.middleName
                    if (fName && lName) {
                        newRecord.personInfo = `${fName} ${mName} ${lName}`.replace(/\s+/g, " ").trim()
                    }
                }
                return newRecord
            }
            return r
        })
        setRecords(updated)
        if (onDataChange) {
            onDataChange({ ...data, records: updated })
        }
    }

    const handleDeleteRecord = (id: string | number) => {
        const updated = records.filter((r) => r.id !== id)
        setRecords(updated)
        if (onDataChange) {
            onDataChange({ ...data, records: updated })
        }
        toast({
            title: "Запись удалена",
            description: "Строка удалена из таблицы сказки",
        })
    }

    const handleAddRecord = () => {
        const lastRecord = records[records.length - 1]
        const nextId = records.length > 0 ? Math.max(...records.map((r) => Number(r.id) || 0)) + 1 : 1
        const newRecord: RevisionTableRecord = {
            id: nextId,
            currentHousehold: lastRecord?.currentHousehold || "1",
            previousHousehold: lastRecord?.previousHousehold || "1",
            personInfo: "Новая персона",
            firstName: "Имя",
            lastName: lastRecord?.lastName || "Фамилия",
            middleName: "",
            gender: "MALE",
            familyStatus: "член семьи",
            socialStatus: lastRecord?.socialStatus || "крестьяне",
            previousAge: "",
            departureInfo: "",
            departureYear: "",
            departureReason: "",
            currentAge: "25",
        }

        const updated = [...records, newRecord]
        setRecords(updated)
        if (onDataChange) {
            onDataChange({ ...data, records: updated })
        }
        toast({
            title: "Строка добавлена",
            description: "Добавлена новая запись в ревизскую сказку",
        })
    }

    const handleCopyTSV = () => {
        const headers = [
            "№ сей ревизии",
            "№ прошл. ревизии",
            "Мужеский / женский пол (имя и родство)",
            "Имя",
            "Отчество",
            "Фамилия",
            "Пол",
            "Родство",
            "Сословие",
            "По последней ревизии состояло",
            "Из того числа выбыло (причина и год)",
            "Ныне налицо (лет)",
        ]

        const rows = records.map((r) => [
            r.currentHousehold || "",
            r.previousHousehold || "",
            r.personInfo || "",
            r.firstName || "",
            r.middleName || "",
            r.lastName || "",
            r.gender === "MALE" ? "М" : "Ж",
            r.familyStatus || "",
            r.socialStatus || "",
            r.previousAge || "",
            r.departureInfo || "",
            r.currentAge || r.femaleCurrentAge || "",
        ])

        const tsv = [headers.join("\t"), ...rows.map((row) => row.join("\t"))].join("\n")
        navigator.clipboard.writeText(tsv).then(() => {
            setCopied(true)
            toast({
                title: "Скопировано",
                description: "Таблица скопирована в буфер обмена (для Excel / Google Таблиц)",
            })
            setTimeout(() => setCopied(false), 2000)
        })
    }

    const handleExportCSV = () => {
        const headers = [
            "current_household",
            "previous_household",
            "person_info",
            "first_name",
            "middle_name",
            "last_name",
            "gender",
            "family_status",
            "social_status",
            "previous_age",
            "departure_info",
            "current_age",
        ]

        const rows = records.map((r) => [
            `"${(r.currentHousehold || "").replace(/"/g, '""')}"`,
            `"${(r.previousHousehold || "").replace(/"/g, '""')}"`,
            `"${(r.personInfo || "").replace(/"/g, '""')}"`,
            `"${(r.firstName || "").replace(/"/g, '""')}"`,
            `"${(r.middleName || "").replace(/"/g, '""')}"`,
            `"${(r.lastName || "").replace(/"/g, '""')}"`,
            `"${r.gender}"`,
            `"${(r.familyStatus || "").replace(/"/g, '""')}"`,
            `"${(r.socialStatus || "").replace(/"/g, '""')}"`,
            `"${(r.previousAge || "").replace(/"/g, '""')}"`,
            `"${(r.departureInfo || "").replace(/"/g, '""')}"`,
            `"${(r.currentAge || r.femaleCurrentAge || "").replace(/"/g, '""')}"`,
        ])

        const csvContent = "\uFEFF" + [headers.join(";"), ...rows.map((row) => row.join(";"))].join("\n")
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
        const url = URL.createObjectURL(blob)
        const link = document.createElement("a")
        link.setAttribute("href", url)
        link.setAttribute("download", `revision_skazka_${data.year || "document"}.csv`)
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
    }

    // Фильтрация записей
    const filteredRecords = records.filter((r) => {
        if (!searchQuery.trim()) return true
        const q = searchQuery.toLowerCase()
        return (
            (r.personInfo && r.personInfo.toLowerCase().includes(q)) ||
            (r.firstName && r.firstName.toLowerCase().includes(q)) ||
            (r.lastName && r.lastName.toLowerCase().includes(q)) ||
            (r.familyStatus && r.familyStatus.toLowerCase().includes(q)) ||
            (r.socialStatus && r.socialStatus.toLowerCase().includes(q)) ||
            (r.currentHousehold && r.currentHousehold.toLowerCase().includes(q)) ||
            (r.departureInfo && r.departureInfo.toLowerCase().includes(q))
        )
    })

    // Подсчет статистики
    const totalRecords = records.length
    const maleCount = records.filter((r) => r.gender === "MALE").length
    const femaleCount = records.filter((r) => r.gender === "FEMALE").length
    const departedCount = records.filter((r) => r.departureInfo || r.departureYear || r.departureReason).length
    const presentCount = totalRecords - departedCount
    const uniqueHouseholds = new Set(records.map((r) => r.currentHousehold).filter(Boolean)).size

    return (
        <Card className="w-full border-border/80 shadow-md bg-card/60 backdrop-blur-sm">
            <CardHeader className="pb-3 border-b bg-muted/20">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline" className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-300 flex items-center gap-1 text-xs">
                                <ScrollText className="h-3.5 w-3.5" />
                                Ревизская сказка
                            </Badge>
                            {data.revisionNumber && (
                                <Badge variant="secondary" className="text-xs">
                                    {data.revisionNumber.includes("ревизия") ? data.revisionNumber : `${data.revisionNumber}-я ревизия`}
                                </Badge>
                            )}
                            {data.year && (
                                <Badge variant="outline" className="text-xs font-mono">
                                    {data.year} год
                                </Badge>
                            )}
                        </div>
                        <CardTitle className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                            <span>{data.documentTitle || "Ревизская сказка"}</span>
                        </CardTitle>
                        <CardDescription className="text-xs text-muted-foreground flex flex-wrap gap-x-4 gap-y-1">
                            {data.province && <span>Губерния: <strong className="text-foreground">{data.province}</strong></span>}
                            {data.uyezd && <span>Уезд: <strong className="text-foreground">{data.uyezd}</strong></span>}
                            {data.volost && <span>Волость: <strong className="text-foreground">{data.volost}</strong></span>}
                            {data.place && <span>Населенный пункт: <strong className="text-foreground">{data.place}</strong></span>}
                            {data.landowner && <span>Владелец: <strong className="text-foreground">{data.landowner}</strong></span>}
                        </CardDescription>
                    </div>

                    {/* Кнопка переноса в форму */}
                    {onTransferToForm && (
                        <div className="flex items-center gap-2 shrink-0">
                            <Button
                                onClick={() => onTransferToForm(data)}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm flex items-center gap-2"
                            >
                                <ArrowRightCircle className="h-4 w-4" />
                                <span>Перенести в форму</span>
                                <Badge variant="secondary" className="ml-1 bg-white/20 text-white hover:bg-white/30 text-[10px] px-1.5">
                                    {records.length}
                                </Badge>
                            </Button>
                        </div>
                    )}
                </div>

                {/* Статистические показатели */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 pt-3 text-xs">
                    <div className="bg-background/80 border rounded p-2 flex items-center justify-between">
                        <span className="text-muted-foreground flex items-center gap-1">
                            <Users className="h-3.5 w-3.5 text-blue-500" />
                            Всего душ:
                        </span>
                        <span className="font-semibold text-foreground">{totalRecords}</span>
                    </div>
                    <div className="bg-background/80 border rounded p-2 flex items-center justify-between">
                        <span className="text-muted-foreground">Мужчин / Женщин:</span>
                        <span className="font-semibold text-foreground">{maleCount} / {femaleCount}</span>
                    </div>
                    <div className="bg-background/80 border rounded p-2 flex items-center justify-between">
                        <span className="text-muted-foreground flex items-center gap-1">
                            <UserCheck className="h-3.5 w-3.5 text-emerald-500" />
                            Ныне налицо:
                        </span>
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">{presentCount}</span>
                    </div>
                    <div className="bg-background/80 border rounded p-2 flex items-center justify-between">
                        <span className="text-muted-foreground flex items-center gap-1">
                            <UserMinus className="h-3.5 w-3.5 text-rose-500" />
                            Выбыло:
                        </span>
                        <span className="font-semibold text-rose-600 dark:text-rose-400">{departedCount}</span>
                    </div>
                    <div className="bg-background/80 border rounded p-2 flex items-center justify-between col-span-2 sm:col-span-1">
                        <span className="text-muted-foreground">Семей (дворов):</span>
                        <span className="font-semibold text-foreground">{uniqueHouseholds}</span>
                    </div>
                </div>

                {/* Панель поиска и действий */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-3">
                    <div className="relative flex-1 max-w-sm">
                        <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                        <Input
                            placeholder="Поиск по имени, фамилии, родству или семье..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-8 h-8 text-xs bg-background"
                        />
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery("")}
                                className="absolute right-2 top-2 text-xs text-muted-foreground hover:text-foreground"
                            >
                                ✕
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                        {!readOnly && (
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={handleAddRecord}
                                className="h-8 text-xs flex items-center gap-1"
                            >
                                <Plus className="h-3.5 w-3.5 text-emerald-600" />
                                <span>Добавить строку</span>
                            </Button>
                        )}
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={handleCopyTSV}
                            className="h-8 text-xs flex items-center gap-1"
                            title="Скопировать для вставки в Excel"
                        >
                            {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                            <span>{copied ? "Скопировано" : "Копировать"}</span>
                        </Button>
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={handleExportCSV}
                            className="h-8 text-xs flex items-center gap-1"
                            title="Скачать в формате CSV"
                        >
                            <Download className="h-3.5 w-3.5" />
                            <span>CSV</span>
                        </Button>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="p-0">
                <div className="overflow-x-auto">
                    <Table className="border-collapse text-xs">
                        {/* Историческая шапка Ревизской сказки (двухуровневая) */}
                        <TableHeader className="bg-muted/40 text-[11px] select-none">
                            <TableRow className="border-b border-border divide-x divide-border">
                                <TableHead colSpan={2} className="text-center font-bold py-2 bg-muted/60 text-foreground">
                                    Семьи
                                </TableHead>
                                <TableHead rowSpan={2} className="text-center font-bold min-w-[280px] max-w-[360px] py-2 bg-muted/50 text-foreground">
                                    Сказка о ревизии душ (мужеский и женский пол)
                                    <div className="text-[10px] font-normal text-muted-foreground mt-0.5">
                                        Имя, отчество, фамилия, родство к главе семьи, сословие
                                    </div>
                                </TableHead>
                                <TableHead rowSpan={2} className="text-center font-bold min-w-[130px] max-w-[170px] py-2 bg-muted/50 text-foreground">
                                    Фамилия / Имя / Отчество
                                    <div className="text-[10px] font-normal text-muted-foreground mt-0.5">
                                        Для базы данных
                                    </div>
                                </TableHead>
                                <TableHead rowSpan={2} className="text-center font-bold w-[60px] py-2 bg-muted/50 text-foreground">
                                    Пол
                                </TableHead>
                                <TableHead rowSpan={2} className="text-center font-bold min-w-[80px] max-w-[100px] py-2 bg-muted/60 text-foreground">
                                    По последней ревизии состояло
                                    <div className="text-[10px] font-normal text-muted-foreground mt-0.5">
                                        (лѣта)
                                    </div>
                                </TableHead>
                                <TableHead rowSpan={2} className="text-center font-bold min-w-[150px] max-w-[220px] py-2 bg-muted/50 text-foreground">
                                    Изъ того числа выбыло
                                    <div className="text-[10px] font-normal text-muted-foreground mt-0.5">
                                        Когда именно и по какому случаю (умер, рекрут)
                                    </div>
                                </TableHead>
                                <TableHead rowSpan={2} className="text-center font-bold min-w-[80px] max-w-[100px] py-2 bg-muted/60 text-foreground">
                                    Нынѣ налицо
                                    <div className="text-[10px] font-normal text-muted-foreground mt-0.5">
                                        (лѣта)
                                    </div>
                                </TableHead>
                                {!readOnly && (
                                    <TableHead rowSpan={2} className="w-[45px] text-center p-0 py-2 bg-muted/50">
                                        #
                                    </TableHead>
                                )}
                            </TableRow>
                            <TableRow className="border-b border-border divide-x divide-border">
                                <TableHead className="text-center font-semibold w-[65px] py-1 bg-muted/30 text-foreground">
                                    По посл. ревизіи
                                </TableHead>
                                <TableHead className="text-center font-semibold w-[65px] py-1 bg-muted/30 text-foreground">
                                    По сей ревизіи
                                </TableHead>
                            </TableRow>
                        </TableHeader>

                        <TableBody className="divide-y divide-border/60">
                            {filteredRecords.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={readOnly ? 8 : 9} className="text-center py-10 text-muted-foreground">
                                        {searchQuery ? (
                                            <div>
                                                По запросу «{searchQuery}» ничего не найдено.
                                                <Button
                                                    variant="link"
                                                    size="sm"
                                                    onClick={() => setSearchQuery("")}
                                                    className="block mx-auto mt-1"
                                                >
                                                    Сбросить поиск
                                                </Button>
                                            </div>
                                        ) : (
                                            <div className="space-y-2">
                                                <p>Таблица ревизской сказки пуста.</p>
                                                {!readOnly && (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => {
                                                            setRecords(EXAMPLE_REVISION_RECORDS.records)
                                                            if (onDataChange) {
                                                                onDataChange(EXAMPLE_REVISION_RECORDS)
                                                            }
                                                        }}
                                                    >
                                                        Загрузить эталонный образец (X ревизия 1858 г.)
                                                    </Button>
                                                )}
                                            </div>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredRecords.map((record, index) => {
                                    const isDeparted = Boolean(record.departureInfo || record.departureYear || record.departureReason)
                                    const isFemale = record.gender === "FEMALE"

                                    return (
                                        <TableRow
                                            key={record.id}
                                            className={`transition-colors hover:bg-muted/40 divide-x divide-border/40 ${
                                                isDeparted
                                                    ? "bg-rose-50/20 dark:bg-rose-950/10 text-muted-foreground"
                                                    : isFemale
                                                    ? "bg-purple-50/10 dark:bg-purple-950/5"
                                                    : ""
                                            }`}
                                        >
                                            {/* № семьи по последней ревизии */}
                                            <TableCell className="p-1 align-top text-center w-[65px] font-mono">
                                                <InlineEditCell
                                                    value={record.previousHousehold}
                                                    onSave={(val) => handleRecordCellChange(record.id, "previousHousehold", val)}
                                                    align="center"
                                                    readOnly={readOnly}
                                                    placeholder="—"
                                                />
                                            </TableCell>

                                            {/* № семьи по сей ревизии */}
                                            <TableCell className="p-1 align-top text-center w-[65px] font-mono font-medium">
                                                <InlineEditCell
                                                    value={record.currentHousehold}
                                                    onSave={(val) => handleRecordCellChange(record.id, "currentHousehold", val)}
                                                    align="center"
                                                    readOnly={readOnly}
                                                    placeholder="—"
                                                />
                                            </TableCell>

                                            {/* Сказка о ревизии душ (текст записи, родство, звание) */}
                                            <TableCell className="p-1 align-top min-w-[280px] max-w-[360px]">
                                                <div className="space-y-1">
                                                    <InlineEditCell
                                                        value={record.personInfo}
                                                        onSave={(val) => handleRecordCellChange(record.id, "personInfo", val)}
                                                        multiline
                                                        readOnly={readOnly}
                                                        className="font-medium text-foreground leading-snug"
                                                        placeholder="Имя, отчество, родство к главе семьи..."
                                                    />
                                                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5 text-[10px]">
                                                        {record.familyStatus && (
                                                            <span className="inline-flex items-center px-1.5 py-0.2 rounded bg-blue-100/70 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200">
                                                                {record.familyStatus}
                                                            </span>
                                                        )}
                                                        {record.socialStatus && (
                                                            <span className="text-muted-foreground">
                                                                {record.socialStatus}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </TableCell>

                                            {/* Структурированное ФИО */}
                                            <TableCell className="p-1 align-top min-w-[130px] max-w-[170px] space-y-0.5">
                                                <div className="flex items-center gap-1 text-[11px]">
                                                    <span className="text-muted-foreground text-[10px] w-4">Ф:</span>
                                                    <InlineEditCell
                                                        value={record.lastName}
                                                        onSave={(val) => handleRecordCellChange(record.id, "lastName", val)}
                                                        readOnly={readOnly}
                                                        placeholder="фамилия"
                                                        className="font-medium"
                                                    />
                                                </div>
                                                <div className="flex items-center gap-1 text-[11px]">
                                                    <span className="text-muted-foreground text-[10px] w-4">И:</span>
                                                    <InlineEditCell
                                                        value={record.firstName}
                                                        onSave={(val) => handleRecordCellChange(record.id, "firstName", val)}
                                                        readOnly={readOnly}
                                                        placeholder="имя"
                                                    />
                                                </div>
                                                <div className="flex items-center gap-1 text-[11px]">
                                                    <span className="text-muted-foreground text-[10px] w-4">О:</span>
                                                    <InlineEditCell
                                                        value={record.middleName}
                                                        onSave={(val) => handleRecordCellChange(record.id, "middleName", val)}
                                                        readOnly={readOnly}
                                                        placeholder="отчество"
                                                    />
                                                </div>
                                            </TableCell>

                                            {/* Пол */}
                                            <TableCell className="p-1 align-top text-center w-[60px]">
                                                <button
                                                    disabled={readOnly}
                                                    onClick={() => {
                                                        const nextGender = record.gender === "MALE" ? "FEMALE" : "MALE"
                                                        handleRecordCellChange(record.id, "gender", nextGender)
                                                    }}
                                                    title={readOnly ? undefined : "Кликните для смены пола"}
                                                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                                                        record.gender === "MALE"
                                                            ? "bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200"
                                                            : "bg-pink-100 text-pink-800 dark:bg-pink-900/50 dark:text-pink-200"
                                                    }`}
                                                >
                                                    {record.gender === "MALE" ? "Муж." : "Жен."}
                                                </button>
                                            </TableCell>

                                            {/* По последней ревизии состояло (лет) */}
                                            <TableCell className="p-1 align-top text-center w-[80px] font-mono">
                                                <InlineEditCell
                                                    value={record.previousAge}
                                                    onSave={(val) => handleRecordCellChange(record.id, "previousAge", val)}
                                                    align="center"
                                                    readOnly={readOnly}
                                                    placeholder="—"
                                                />
                                            </TableCell>

                                            {/* Из того числа выбыло (причина, год) */}
                                            <TableCell className="p-1 align-top min-w-[150px] max-w-[220px]">
                                                <InlineEditCell
                                                    value={record.departureInfo}
                                                    onSave={(val) => {
                                                        handleRecordCellChange(record.id, "departureInfo", val)
                                                        // Попробуем извлечь год выбытия
                                                        const yearMatch = val.match(/\b(18\d\d|17\d\d)\b/)
                                                        if (yearMatch) {
                                                            handleRecordCellChange(record.id, "departureYear", yearMatch[1])
                                                        }
                                                    }}
                                                    multiline
                                                    readOnly={readOnly}
                                                    placeholder="—"
                                                    className={isDeparted ? "text-rose-600 dark:text-rose-400 font-medium" : ""}
                                                />
                                                {record.departureYear && (
                                                    <div className="text-[10px] text-muted-foreground mt-0.5">
                                                        Год: <span className="font-mono">{record.departureYear}</span>
                                                    </div>
                                                )}
                                            </TableCell>

                                            {/* Ныне налицо (лет) */}
                                            <TableCell className="p-1 align-top text-center w-[80px] font-mono font-semibold">
                                                <InlineEditCell
                                                    value={record.currentAge || record.femaleCurrentAge}
                                                    onSave={(val) => handleRecordCellChange(record.id, "currentAge", val)}
                                                    align="center"
                                                    readOnly={readOnly}
                                                    placeholder={isDeparted ? "выбыл" : "—"}
                                                    className={isDeparted ? "text-muted-foreground/40" : "text-emerald-700 dark:text-emerald-300"}
                                                />
                                            </TableCell>

                                            {/* Действия со строкой */}
                                            {!readOnly && (
                                                <TableCell className="p-1 align-top text-center w-[45px]">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => handleDeleteRecord(record.id)}
                                                        className="h-6 w-6 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                                        title="Удалить строку"
                                                    >
                                                        <Trash2 className="h-3 w-3" />
                                                    </Button>
                                                </TableCell>
                                            )}
                                        </TableRow>
                                    )
                                })
                            )}
                        </TableBody>
                    </Table>
                </div>

                {/* Подсказка по формуляру ревизской сказки */}
                <div className="p-3 bg-muted/20 border-t flex items-start gap-2 text-[11px] text-muted-foreground">
                    <HelpCircle className="h-4 w-4 shrink-0 text-muted-foreground/70 mt-0.5" />
                    <div>
                        <strong className="text-foreground">Справка по ревизской сказке:</strong> Нажмите на любую ячейку для
                        быстрого редактирования. Левая сторона формуляра фиксирует мужской пол (глава семьи, сыновья, братья, снохи),
                        возраст по прошлой ревизии, дату/причину выбытия (умер, рекрут, бежал, отпущен) и возраст налицо.
                        При нажатии «Перенести в форму» все персоны конвертируются в персональные карточки документа с расчетом возраста и выбытия.
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}
