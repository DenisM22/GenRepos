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
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import {
    MetricTableData,
    MetricTableRecord,
    MetricMarriageRecord,
    MetricDeathRecord,
    MetricRecordType,
    EXAMPLE_BIRTH_RECORDS,
    EXAMPLE_MARRIAGE_RECORDS,
    EXAMPLE_DEATH_RECORDS,
} from "@/app/types/metricTable"
import {
    BookOpen,
    Copy,
    Check,
    Download,
    Edit3,
    Plus,
    Search,
    Trash2,
    ArrowRightCircle,
    RotateCcw,
    Baby,
    Heart,
    Skull,
    FileSpreadsheet,
    FileText,
} from "lucide-react"
import { toast } from "@/components/ui/use-toast"

interface MetricBookTableProps {
    data: MetricTableData
    onDataChange?: (updated: MetricTableData) => void
    onTransferToForm?: (data: MetricTableData) => void
    readOnly?: boolean
    previewImageUrl?: string | null
}

/**
 * Компонент ячейки с быстрым редактированием текста по клику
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
        const trimmed = currentValue.trim()
        const oldTrimmed = (value != null ? String(value) : "").trim()
        if (trimmed !== oldTrimmed) {
            onSave(currentValue)
        }
    }

    const handleCancel = () => {
        setIsEditing(false)
        setCurrentValue(value != null ? String(value) : "")
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Escape") {
            e.preventDefault()
            e.stopPropagation()
            handleCancel()
        } else if (e.key === "Enter") {
            if (!multiline || e.ctrlKey || e.metaKey) {
                e.preventDefault()
                e.stopPropagation()
                handleSave()
            }
        }
    }

    if (isEditing) {
        return (
            <div
                className="relative z-30 w-full"
                onClick={(e) => e.stopPropagation()}
                onDoubleClick={(e) => e.stopPropagation()}
            >
                {multiline ? (
                    <textarea
                        ref={inputRef as React.RefObject<HTMLTextAreaElement>}
                        value={currentValue}
                        onChange={(e) => setCurrentValue(e.target.value)}
                        onBlur={handleSave}
                        onKeyDown={handleKeyDown}
                        rows={Math.min(6, Math.max(2, (currentValue || "").split("\n").length + 1))}
                        className={`w-full bg-background border-2 border-primary/70 rounded-md p-1.5 text-xs text-foreground shadow-md focus:outline-none focus:ring-2 focus:ring-primary/40 resize-y font-sans leading-relaxed ${inputClassName}`}
                        placeholder={placeholder}
                    />
                ) : (
                    <input
                        ref={inputRef as React.RefObject<HTMLInputElement>}
                        type="text"
                        value={currentValue}
                        onChange={(e) => setCurrentValue(e.target.value)}
                        onBlur={handleSave}
                        onKeyDown={handleKeyDown}
                        className={`w-full bg-background border-2 border-primary/70 rounded-md px-1.5 py-0.5 text-xs text-${align} text-foreground shadow-md focus:outline-none focus:ring-2 focus:ring-primary/40 font-sans ${inputClassName}`}
                        placeholder={placeholder}
                    />
                )}
                <div className="flex items-center justify-between text-[10px] text-muted-foreground mt-0.5 px-0.5 select-none">
                    <span>{multiline ? "Ctrl+Enter — сохранить" : "Enter — сохранить"}</span>
                    <span>Esc — отмена</span>
                </div>
            </div>
        )
    }

    const hasValue = value != null && String(value).trim().length > 0

    return (
        <div
            onClick={(e) => {
                e.stopPropagation()
                setIsEditing(true)
            }}
            title={title || "Нажмите для редактирования"}
            className={`group/edit relative cursor-text rounded px-1.5 py-1 -mx-1 -my-0.5 transition-all text-${align} hover:bg-primary/10 hover:ring-1 hover:ring-primary/40 ${className}`}
        >
            {hasValue ? (
                <span className="break-words">{value}</span>
            ) : (
                <span className="text-muted-foreground/40 italic">{placeholder}</span>
            )}
            <span className="inline-block ml-1 opacity-0 group-hover/edit:opacity-60 transition-opacity text-primary align-middle">
                <Edit3 className="h-3 w-3 inline" />
            </span>
        </div>
    )
}

export function MetricBookTable({
    data,
    onDataChange,
    onTransferToForm,
    readOnly = false,
    previewImageUrl,
}: MetricBookTableProps) {
    const recordType: MetricRecordType = data.recordType || "births"
    const [searchQuery, setSearchQuery] = useState("")
    const [copied, setCopied] = useState(false)

    // Редактирование / добавление для каждого типа
    const [editingBirth, setEditingBirth] = useState<MetricTableRecord | null>(null)
    const [isAddBirthOpen, setIsAddBirthOpen] = useState(false)

    const [editingMarriage, setEditingMarriage] = useState<MetricMarriageRecord | null>(null)
    const [isAddMarriageOpen, setIsAddMarriageOpen] = useState(false)

    const [editingDeath, setEditingDeath] = useState<MetricDeathRecord | null>(null)
    const [isAddDeathOpen, setIsAddDeathOpen] = useState(false)

    const records = data.records || []

    const syncData = (nextRecords: any[]): MetricTableData => {
        const nextData: MetricTableData = { ...data, records: nextRecords }
        if (recordType === "births") nextData.birthRecords = nextRecords
        else if (recordType === "marriages") nextData.marriageRecords = nextRecords
        else if (recordType === "deaths") nextData.deathRecords = nextRecords
        return nextData
    }

    // Быстрое инлайн-редактирование ячейки прямо в таблице
    const handleCellChange = (id: string | number, field: string, value: string) => {
        const nextRecords = records.map((r: any) => {
            if (r.id === id) {
                const updated = { ...r, [field]: value }
                // Дополнительная синхронизация
                if (recordType === "births") {
                    if (field === "name") updated.newbornName = value
                } else if (recordType === "deaths") {
                    if (field === "maleAge" || field === "femaleAge") {
                        updated.age = value
                    }
                }
                return updated
            }
            return r
        })
        onDataChange?.(syncData(nextRecords))
    }

    // --- Обработчики обновления, удаления и добавления ---
    const handleUpdateRecord = (updated: any) => {
        const nextRecords = records.map((r: any) => (r.id === updated.id ? updated : r))
        onDataChange?.(syncData(nextRecords))
        setEditingBirth(null)
        setEditingMarriage(null)
        setEditingDeath(null)
        toast({
            title: "Запись обновлена",
            description: "Изменения успешно сохранены в таблице",
        })
    }

    const handleDeleteRecord = (id: string | number) => {
        const nextRecords = records.filter((r: any) => r.id !== id)
        onDataChange?.(syncData(nextRecords))
        toast({
            title: "Запись удалена",
            description: "Запись исключена из таблицы",
        })
    }

    const handleAddRecord = (newRec: any) => {
        const nextRecords = [...records, { ...newRec, id: Date.now() }]
        onDataChange?.(syncData(nextRecords))
        setIsAddBirthOpen(false)
        setIsAddMarriageOpen(false)
        setIsAddDeathOpen(false)
        toast({
            title: "Запись добавлена",
            description: "Новая строка добавлена в таблицу",
        })
    }

    // --- Фильтрация ---
    const filteredRecords = records.filter((r: any) => {
        if (!searchQuery.trim()) return true
        const q = searchQuery.toLowerCase()
        if (recordType === "marriages") {
            return (
                r.groomInfo?.toLowerCase().includes(q) ||
                r.brideInfo?.toLowerCase().includes(q) ||
                r.priest?.toLowerCase().includes(q) ||
                r.guarantors?.toLowerCase().includes(q) ||
                r.month?.toLowerCase().includes(q) ||
                r.marriageNumber?.toLowerCase().includes(q)
            )
        }
        if (recordType === "deaths") {
            return (
                r.deceasedInfo?.toLowerCase().includes(q) ||
                r.deathCause?.toLowerCase().includes(q) ||
                r.burialPlace?.toLowerCase().includes(q) ||
                r.confessorPriest?.toLowerCase().includes(q) ||
                r.burialPriest?.toLowerCase().includes(q) ||
                r.month?.toLowerCase().includes(q) ||
                r.maleNumber?.toLowerCase().includes(q) ||
                r.femaleNumber?.toLowerCase().includes(q)
            )
        }
        // Births
        return (
            r.name?.toLowerCase().includes(q) ||
            r.parents?.toLowerCase().includes(q) ||
            r.godparents?.toLowerCase().includes(q) ||
            r.priest?.toLowerCase().includes(q) ||
            r.month?.toLowerCase().includes(q) ||
            r.maleNumber?.toLowerCase().includes(q) ||
            r.femaleNumber?.toLowerCase().includes(q)
        )
    })

    // --- Экспорт в CSV / TSV ---
    const handleExportCsv = () => {
        let headers: string[] = []
        let rows: string[][] = []

        if (recordType === "marriages") {
            headers = [
                "№ брака",
                "Месяц",
                "День венчания",
                "Жених",
                "Лета жениха",
                "Невеста",
                "Лета невесты",
                "Священнослужители",
                "Поручители",
                "Свидетели",
            ]
            rows = records.map((r: MetricMarriageRecord) => [
                r.marriageNumber,
                r.month,
                r.marriageDay,
                `"${(r.groomInfo || "").replace(/"/g, '""')}"`,
                r.groomAge,
                `"${(r.brideInfo || "").replace(/"/g, '""')}"`,
                r.brideAge,
                `"${(r.priest || "").replace(/"/g, '""')}"`,
                `"${(r.guarantors || "").replace(/"/g, '""')}"`,
                `"${(r.witnesses || "").replace(/"/g, '""')}"`,
            ])
        } else if (recordType === "deaths") {
            headers = [
                "№ муж.",
                "№ жен.",
                "Месяц",
                "День смерти",
                "День погребения",
                "Умерший",
                "Лета умершего (М)",
                "Лета умершего (Ж)",
                "Причина смерти",
                "Исповедовал",
                "Погребал и где",
                "Свидетели",
            ]
            rows = records.map((r: MetricDeathRecord) => [
                r.maleNumber,
                r.femaleNumber,
                r.month,
                r.deathDay,
                r.burialDay,
                `"${(r.deceasedInfo || "").replace(/"/g, '""')}"`,
                r.maleAge || "",
                r.femaleAge || "",
                `"${(r.deathCause || "").replace(/"/g, '""')}"`,
                `"${(r.confessorPriest || "").replace(/"/g, '""')}"`,
                `"${(r.burialPriest || "").replace(/"/g, '""')} ${r.burialPlace || ""}"`,
                `"${(r.witnesses || "").replace(/"/g, '""')}"`,
            ])
        } else {
            headers = [
                "№ муж.",
                "№ жен.",
                "Месяц",
                "День рождения",
                "День крещения",
                "Имя родившегося",
                "Родители",
                "Восприемники",
                "Священнослужители",
                "Свидетели",
            ]
            rows = records.map((r: MetricTableRecord) => [
                r.maleNumber,
                r.femaleNumber,
                r.month,
                r.birthDay,
                r.baptismDay,
                `"${(r.name || "").replace(/"/g, '""')}"`,
                `"${(r.parents || "").replace(/"/g, '""')}"`,
                `"${(r.godparents || "").replace(/"/g, '""')}"`,
                `"${(r.priest || "").replace(/"/g, '""')}"`,
                `"${(r.witnesses || "").replace(/"/g, '""')}"`,
            ])
        }

        const csvContent = "\uFEFF" + [headers.join(";"), ...rows.map((row) => row.join(";"))].join("\r\n")
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `metric_${recordType}_${data.year || "records"}.csv`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)

        toast({
            title: "CSV выгружен",
            description: `Таблица "${recordType}" сохранена в формате CSV (Excel-совместимый)`,
        })
    }

    const handleCopyExcelTsv = () => {
        let headers: string[] = []
        let rows: string[][] = []

        if (recordType === "marriages") {
            headers = ["№ брака", "Месяц", "День", "Жених", "Возраст жениха", "Невеста", "Возраст невесты", "Священник", "Поручители", "Свидетели"]
            rows = records.map((r: MetricMarriageRecord) => [
                r.marriageNumber,
                r.month,
                r.marriageDay,
                r.groomInfo || "",
                r.groomAge || "",
                r.brideInfo || "",
                r.brideAge || "",
                r.priest || "",
                r.guarantors || "",
                r.witnesses || "",
            ])
        } else if (recordType === "deaths") {
            headers = ["№ М", "№ Ж", "Месяц", "День смерти", "День погребения", "Умерший", "Возраст М", "Возраст Ж", "Причина смерти", "Исповедовал", "Погребал", "Кладбище"]
            rows = records.map((r: MetricDeathRecord) => [
                r.maleNumber,
                r.femaleNumber,
                r.month,
                r.deathDay,
                r.burialDay,
                r.deceasedInfo || "",
                r.maleAge || "",
                r.femaleAge || "",
                r.deathCause || "",
                r.confessorPriest || "",
                r.burialPriest || "",
                r.burialPlace || "",
            ])
        } else {
            headers = ["№ М", "№ Ж", "Месяц", "День рожд.", "День крещ.", "Имя", "Родители", "Восприемники", "Священник", "Свидетели"]
            rows = records.map((r: MetricTableRecord) => [
                r.maleNumber,
                r.femaleNumber,
                r.month,
                r.birthDay,
                r.baptismDay,
                r.name,
                r.parents,
                r.godparents,
                r.priest,
                r.witnesses,
            ])
        }

        const tsv = [headers.join("\t"), ...rows.map((row) => row.join("\t"))].join("\r\n")
        navigator.clipboard.writeText(tsv)
        setCopied(true)
        toast({
            title: "Скопировано для Excel",
            description: "Таблица скопирована в буфер обмена (вставьте в Excel через Ctrl+V)",
        })
        setTimeout(() => setCopied(false), 2000)
    }

    const typeMeta = {
        births: {
            title: "Часть I: О родившихся",
            badgeText: "О родившихся",
            icon: Baby,
            transferText: "Перенести в форму (Записи рождения)",
            color: "text-blue-600 bg-blue-50 border-blue-200",
        },
        marriages: {
            title: "Часть II: О бракосочетавшихся",
            badgeText: "О бракосочетавшихся",
            icon: Heart,
            transferText: "Перенести в форму (Записи брака)",
            color: "text-rose-600 bg-rose-50 border-rose-200",
        },
        deaths: {
            title: "Часть III: О умерших",
            badgeText: "О умерших",
            icon: Skull,
            transferText: "Перенести в форму (Записи смерти)",
            color: "text-amber-700 bg-amber-50 border-amber-200",
        },
    }[recordType]

    const TypeIcon = typeMeta.icon

    return (
        <Card className="border shadow-sm overflow-hidden bg-card">
            {/* Заголовок таблицы и инструменты */}
            <CardHeader className="pb-3 border-b bg-muted/20">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline" className={`gap-1.5 py-0.5 px-2.5 font-medium ${typeMeta.color}`}>
                                <TypeIcon className="h-3.5 w-3.5" />
                                <span>{typeMeta.title}</span>
                            </Badge>
                            <Badge variant="secondary" className="font-mono text-xs">
                                Записей: {records.length}
                            </Badge>
                            {data.year && (
                                <Badge variant="outline" className="text-xs">
                                    {data.year} год
                                </Badge>
                            )}
                        </div>
                        <CardTitle className="text-base sm:text-lg font-serif tracking-wide mt-1.5">
                            {data.documentTitle || typeMeta.title}
                        </CardTitle>
                        <CardDescription className="text-xs">
                            Историческая дореволюционная форма метрической книги Синодального ведомства.
                            Кликните по любой ячейке для редактирования текста на месте.
                        </CardDescription>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {/* Кнопка переноса в форму */}
                        {onTransferToForm && (
                            <Button
                                size="sm"
                                onClick={() => onTransferToForm(data)}
                                className="h-8 gap-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                            >
                                <ArrowRightCircle className="h-3.5 w-3.5" />
                                {typeMeta.transferText}
                            </Button>
                        )}

                        {/* Добавление записи */}
                        {!readOnly && (
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                    if (recordType === "marriages") setIsAddMarriageOpen(true)
                                    else if (recordType === "deaths") setIsAddDeathOpen(true)
                                    else setIsAddBirthOpen(true)
                                }}
                                className="h-8 gap-1 text-xs"
                            >
                                <Plus className="h-3.5 w-3.5" />
                                Добавить строку
                            </Button>
                        )}

                        {/* Экспорт */}
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={handleExportCsv}
                            className="h-8 gap-1 text-xs text-muted-foreground hover:text-foreground"
                            title="Скачать в CSV"
                        >
                            <Download className="h-3.5 w-3.5" />
                            CSV
                        </Button>
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={handleCopyExcelTsv}
                            className="h-8 gap-1 text-xs text-muted-foreground hover:text-foreground"
                            title="Копировать для Excel"
                        >
                            {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                            Excel
                        </Button>
                    </div>
                </div>

                {/* Поиск */}
                <div className="pt-2">
                    <div className="relative max-w-sm">
                        <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                        <Input
                            placeholder="Поиск по фамилии, именам, местам..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-8 h-8 text-xs bg-background"
                        />
                    </div>
                </div>
            </CardHeader>

            {/* Табличная область */}
            <CardContent className="p-0 overflow-x-auto">
                {recordType === "marriages" ? (
                    /* ТАБЛИЦА БРАКОСОЧЕТАВШИХСЯ */
                    <Table className="min-w-[1200px] border-collapse text-xs">
                        <TableHeader className="bg-muted/40 font-serif sticky top-0 z-10">
                            <TableRow className="border-b">
                                <TableHead rowSpan={2} className="w-14 text-center border-r font-semibold p-2">
                                    Счетъ браковъ
                                </TableHead>
                                <TableHead colSpan={2} className="text-center border-r font-semibold p-2">
                                    Мѣсяцъ и день
                                </TableHead>
                                <TableHead rowSpan={2} className="min-w-[260px] text-center border-r font-semibold p-2">
                                    Званіе, имя, отчество, фамилія и вѣроисповѣданіе жениха, и которымъ бракомъ
                                </TableHead>
                                <TableHead rowSpan={2} className="w-16 text-center border-r font-semibold p-2">
                                    Лѣта жениха
                                </TableHead>
                                <TableHead rowSpan={2} className="min-w-[260px] text-center border-r font-semibold p-2">
                                    Званіе, имя, отчество, фамилія и вѣроисповѣданіе невѣсты, и которымъ бракомъ
                                </TableHead>
                                <TableHead rowSpan={2} className="w-16 text-center border-r font-semibold p-2">
                                    Лѣта невѣсты
                                </TableHead>
                                <TableHead rowSpan={2} className="min-w-[180px] text-center border-r font-semibold p-2">
                                    Кто совершалъ таинство
                                </TableHead>
                                <TableHead rowSpan={2} className="min-w-[220px] text-center border-r font-semibold p-2">
                                    Кто были поручители
                                </TableHead>
                                <TableHead rowSpan={2} className="w-24 text-center border-r font-semibold p-2">
                                    Рукоприкладство свидѣтелей
                                </TableHead>
                                {!readOnly && (
                                    <TableHead rowSpan={2} className="w-20 text-center font-semibold p-2">
                                        Действия
                                    </TableHead>
                                )}
                            </TableRow>
                            <TableRow className="border-b bg-muted/20 text-[11px]">
                                <TableHead className="w-20 text-center border-r p-1">Мѣсяцъ</TableHead>
                                <TableHead className="w-14 text-center border-r p-1">День</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredRecords.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={readOnly ? 10 : 11} className="text-center py-8 text-muted-foreground">
                                        Записи о бракосочетавшихся не найдены
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredRecords.map((r: MetricMarriageRecord, index: number) => (
                                    <TableRow
                                        key={r.id || index}
                                        className="hover:bg-muted/20 transition-colors border-b"
                                    >
                                        <TableCell className="text-center font-mono font-bold border-r p-2">
                                            <InlineEditCell
                                                value={r.marriageNumber || index + 1}
                                                onSave={(val) => handleCellChange(r.id, "marriageNumber", val)}
                                                align="center"
                                                readOnly={readOnly}
                                                placeholder="1"
                                            />
                                        </TableCell>
                                        <TableCell className="text-center font-medium border-r p-2">
                                            <InlineEditCell
                                                value={r.month}
                                                onSave={(val) => handleCellChange(r.id, "month", val)}
                                                align="center"
                                                readOnly={readOnly}
                                                placeholder="Месяц"
                                            />
                                        </TableCell>
                                        <TableCell className="text-center font-mono border-r p-2">
                                            <InlineEditCell
                                                value={r.marriageDay}
                                                onSave={(val) => handleCellChange(r.id, "marriageDay", val)}
                                                align="center"
                                                readOnly={readOnly}
                                                placeholder="День"
                                            />
                                        </TableCell>
                                        <TableCell className="border-r p-2 leading-relaxed">
                                            <InlineEditCell
                                                value={r.groomInfo || [r.groomLastName, r.groomFirstName, r.groomMiddleName].filter(Boolean).join(" ")}
                                                onSave={(val) => handleCellChange(r.id, "groomInfo", val)}
                                                multiline
                                                readOnly={readOnly}
                                                placeholder="Звание, имя, отчество, фамилия, вероисповедание жениха..."
                                            />
                                        </TableCell>
                                        <TableCell className="text-center font-mono border-r p-2 font-semibold">
                                            <InlineEditCell
                                                value={r.groomAge}
                                                onSave={(val) => handleCellChange(r.id, "groomAge", val)}
                                                align="center"
                                                readOnly={readOnly}
                                                placeholder="Лѣта"
                                            />
                                        </TableCell>
                                        <TableCell className="border-r p-2 leading-relaxed">
                                            <InlineEditCell
                                                value={r.brideInfo || [r.brideLastName, r.brideFirstName, r.brideMiddleName].filter(Boolean).join(" ")}
                                                onSave={(val) => handleCellChange(r.id, "brideInfo", val)}
                                                multiline
                                                readOnly={readOnly}
                                                placeholder="Звание, имя, отчество, фамилия, вероисповедание невесты..."
                                            />
                                        </TableCell>
                                        <TableCell className="text-center font-mono border-r p-2 font-semibold">
                                            <InlineEditCell
                                                value={r.brideAge}
                                                onSave={(val) => handleCellChange(r.id, "brideAge", val)}
                                                align="center"
                                                readOnly={readOnly}
                                                placeholder="Лѣта"
                                            />
                                        </TableCell>
                                        <TableCell className="border-r p-2 leading-relaxed text-[11px] text-muted-foreground">
                                            <InlineEditCell
                                                value={r.priest}
                                                onSave={(val) => handleCellChange(r.id, "priest", val)}
                                                multiline
                                                readOnly={readOnly}
                                                placeholder="Кто совершал таинство..."
                                            />
                                        </TableCell>
                                        <TableCell className="border-r p-2 leading-relaxed text-[11px]">
                                            <InlineEditCell
                                                value={r.guarantors}
                                                onSave={(val) => handleCellChange(r.id, "guarantors", val)}
                                                multiline
                                                readOnly={readOnly}
                                                placeholder="Поручители..."
                                            />
                                        </TableCell>
                                        <TableCell className="border-r p-2 text-center text-muted-foreground text-[11px]">
                                            <InlineEditCell
                                                value={r.witnesses}
                                                onSave={(val) => handleCellChange(r.id, "witnesses", val)}
                                                align="center"
                                                readOnly={readOnly}
                                                placeholder="—"
                                            />
                                        </TableCell>
                                        {!readOnly && (
                                            <TableCell className="text-center p-2" onClick={(e) => e.stopPropagation()}>
                                                <div className="flex items-center justify-center gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 text-muted-foreground hover:text-foreground"
                                                        onClick={() => setEditingMarriage(r)}
                                                        title="Подробная форма редактирования"
                                                    >
                                                        <Edit3 className="h-3.5 w-3.5" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                                        onClick={() => handleDeleteRecord(r.id)}
                                                        title="Удалить строку"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        )}
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                ) : recordType === "deaths" ? (
                    /* ТАБЛИЦА УМЕРШИХ */
                    <Table className="min-w-[1200px] border-collapse text-xs">
                        <TableHeader className="bg-muted/40 font-serif sticky top-0 z-10">
                            <TableRow className="border-b">
                                <TableHead colSpan={2} className="text-center border-r font-semibold p-2">
                                    Счетъ умершихъ
                                </TableHead>
                                <TableHead colSpan={3} className="text-center border-r font-semibold p-2">
                                    Мѣсяцъ и день
                                </TableHead>
                                <TableHead rowSpan={2} className="min-w-[280px] text-center border-r font-semibold p-2">
                                    Званіе, имя, отчество и фамилія умершаго
                                </TableHead>
                                <TableHead colSpan={2} className="text-center border-r font-semibold p-2">
                                    Лѣта умершаго
                                </TableHead>
                                <TableHead rowSpan={2} className="min-w-[150px] text-center border-r font-semibold p-2">
                                    Отъ чего умеръ
                                </TableHead>
                                <TableHead rowSpan={2} className="min-w-[180px] text-center border-r font-semibold p-2">
                                    Кто исповѣдывалъ и пріобщалъ
                                </TableHead>
                                <TableHead rowSpan={2} className="min-w-[200px] text-center border-r font-semibold p-2">
                                    Кто совершалъ погребеніе, и гдѣ погребены
                                </TableHead>
                                <TableHead rowSpan={2} className="w-24 text-center border-r font-semibold p-2">
                                    Рукоприкладство
                                </TableHead>
                                {!readOnly && (
                                    <TableHead rowSpan={2} className="w-20 text-center font-semibold p-2">
                                        Действия
                                    </TableHead>
                                )}
                            </TableRow>
                            <TableRow className="border-b bg-muted/20 text-[11px]">
                                <TableHead className="w-12 text-center border-r p-1">Мужеска</TableHead>
                                <TableHead className="w-12 text-center border-r p-1">Женска</TableHead>
                                <TableHead className="w-20 text-center border-r p-1">Мѣсяцъ</TableHead>
                                <TableHead className="w-14 text-center border-r p-1">Смерти</TableHead>
                                <TableHead className="w-14 text-center border-r p-1">Погребенія</TableHead>
                                <TableHead className="w-14 text-center border-r p-1">Мужеска</TableHead>
                                <TableHead className="w-14 text-center border-r p-1">Женска</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredRecords.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={readOnly ? 11 : 12} className="text-center py-8 text-muted-foreground">
                                        Записи об умерших не найдены
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredRecords.map((r: MetricDeathRecord, index: number) => (
                                    <TableRow
                                        key={r.id || index}
                                        className="hover:bg-muted/20 transition-colors border-b"
                                    >
                                        <TableCell className="text-center font-mono font-bold border-r p-2">
                                            <InlineEditCell
                                                value={r.maleNumber}
                                                onSave={(val) => handleCellChange(r.id, "maleNumber", val)}
                                                align="center"
                                                readOnly={readOnly}
                                                placeholder="—"
                                            />
                                        </TableCell>
                                        <TableCell className="text-center font-mono font-bold border-r p-2">
                                            <InlineEditCell
                                                value={r.femaleNumber}
                                                onSave={(val) => handleCellChange(r.id, "femaleNumber", val)}
                                                align="center"
                                                readOnly={readOnly}
                                                placeholder="—"
                                            />
                                        </TableCell>
                                        <TableCell className="text-center font-medium border-r p-2">
                                            <InlineEditCell
                                                value={r.month}
                                                onSave={(val) => handleCellChange(r.id, "month", val)}
                                                align="center"
                                                readOnly={readOnly}
                                                placeholder="Месяц"
                                            />
                                        </TableCell>
                                        <TableCell className="text-center font-mono border-r p-2">
                                            <InlineEditCell
                                                value={r.deathDay}
                                                onSave={(val) => handleCellChange(r.id, "deathDay", val)}
                                                align="center"
                                                readOnly={readOnly}
                                                placeholder="День"
                                            />
                                        </TableCell>
                                        <TableCell className="text-center font-mono border-r p-2">
                                            <InlineEditCell
                                                value={r.burialDay}
                                                onSave={(val) => handleCellChange(r.id, "burialDay", val)}
                                                align="center"
                                                readOnly={readOnly}
                                                placeholder="День"
                                            />
                                        </TableCell>
                                        <TableCell className="border-r p-2 leading-relaxed">
                                            <InlineEditCell
                                                value={r.deceasedInfo || [r.lastName, r.firstName, r.middleName].filter(Boolean).join(" ")}
                                                onSave={(val) => handleCellChange(r.id, "deceasedInfo", val)}
                                                multiline
                                                readOnly={readOnly}
                                                placeholder="Звание, имя, отчество, фамилия умершего..."
                                            />
                                        </TableCell>
                                        <TableCell className="text-center font-mono border-r p-2 font-semibold">
                                            <InlineEditCell
                                                value={r.maleAge || (r.maleNumber ? r.age : "")}
                                                onSave={(val) => handleCellChange(r.id, "maleAge", val)}
                                                align="center"
                                                readOnly={readOnly}
                                                placeholder="—"
                                            />
                                        </TableCell>
                                        <TableCell className="text-center font-mono border-r p-2 font-semibold">
                                            <InlineEditCell
                                                value={r.femaleAge || (r.femaleNumber ? r.age : "")}
                                                onSave={(val) => handleCellChange(r.id, "femaleAge", val)}
                                                align="center"
                                                readOnly={readOnly}
                                                placeholder="—"
                                            />
                                        </TableCell>
                                        <TableCell className="border-r p-2 leading-relaxed text-foreground font-medium">
                                            <InlineEditCell
                                                value={r.deathCause}
                                                onSave={(val) => handleCellChange(r.id, "deathCause", val)}
                                                multiline
                                                readOnly={readOnly}
                                                placeholder="Причина смерти..."
                                            />
                                        </TableCell>
                                        <TableCell className="border-r p-2 leading-relaxed text-[11px] text-muted-foreground">
                                            <InlineEditCell
                                                value={r.confessorPriest}
                                                onSave={(val) => handleCellChange(r.id, "confessorPriest", val)}
                                                multiline
                                                readOnly={readOnly}
                                                placeholder="Кто исповедовал..."
                                            />
                                        </TableCell>
                                        <TableCell className="border-r p-2 leading-relaxed text-[11px]">
                                            <InlineEditCell
                                                value={r.burialPriest}
                                                onSave={(val) => handleCellChange(r.id, "burialPriest", val)}
                                                multiline
                                                readOnly={readOnly}
                                                placeholder="Кто погребал..."
                                            />
                                            <div className="mt-1 pt-1 border-t border-dashed">
                                                <InlineEditCell
                                                    value={r.burialPlace}
                                                    onSave={(val) => handleCellChange(r.id, "burialPlace", val)}
                                                    readOnly={readOnly}
                                                    className="text-muted-foreground italic"
                                                    placeholder="Кладбище..."
                                                />
                                            </div>
                                        </TableCell>
                                        <TableCell className="border-r p-2 text-center text-muted-foreground text-[11px]">
                                            <InlineEditCell
                                                value={r.witnesses}
                                                onSave={(val) => handleCellChange(r.id, "witnesses", val)}
                                                align="center"
                                                readOnly={readOnly}
                                                placeholder="—"
                                            />
                                        </TableCell>
                                        {!readOnly && (
                                            <TableCell className="text-center p-2" onClick={(e) => e.stopPropagation()}>
                                                <div className="flex items-center justify-center gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 text-muted-foreground hover:text-foreground"
                                                        onClick={() => setEditingDeath(r)}
                                                        title="Подробная форма редактирования"
                                                    >
                                                        <Edit3 className="h-3.5 w-3.5" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                                        onClick={() => handleDeleteRecord(r.id)}
                                                        title="Удалить строку"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        )}
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                ) : (
                    /* ТАБЛИЦА РОДИВШИХСЯ */
                    <Table className="min-w-[1200px] border-collapse text-xs">
                        <TableHeader className="bg-muted/40 font-serif sticky top-0 z-10">
                            <TableRow className="border-b">
                                <TableHead colSpan={2} className="text-center border-r font-semibold p-2">
                                    Счетъ родившихся
                                </TableHead>
                                <TableHead colSpan={3} className="text-center border-r font-semibold p-2">
                                    Мѣсяцъ и день
                                </TableHead>
                                <TableHead rowSpan={2} className="w-28 text-center border-r font-semibold p-2">
                                    Имена родившихся
                                </TableHead>
                                <TableHead rowSpan={2} className="min-w-[320px] text-center border-r font-semibold p-2">
                                    Званіе, имя, отчество и фамилія родителей, и какого вѣроисповѣданія
                                </TableHead>
                                <TableHead rowSpan={2} className="min-w-[300px] text-center border-r font-semibold p-2">
                                    Званіе, имя, отчество и фамилія воспріемниковъ
                                </TableHead>
                                <TableHead rowSpan={2} className="min-w-[200px] text-center border-r font-semibold p-2">
                                    Кто совершалъ таинство крещенія
                                </TableHead>
                                <TableHead rowSpan={2} className="w-24 text-center border-r font-semibold p-2">
                                    Рукоприкладство
                                </TableHead>
                                {!readOnly && (
                                    <TableHead rowSpan={2} className="w-20 text-center font-semibold p-2">
                                        Действия
                                    </TableHead>
                                )}
                            </TableRow>
                            <TableRow className="border-b bg-muted/20 text-[11px]">
                                <TableHead className="w-12 text-center border-r p-1">Мужеска</TableHead>
                                <TableHead className="w-12 text-center border-r p-1">Женска</TableHead>
                                <TableHead className="w-20 text-center border-r p-1">Мѣсяцъ</TableHead>
                                <TableHead className="w-14 text-center border-r p-1">Рожденія</TableHead>
                                <TableHead className="w-14 text-center border-r p-1">Крещенія</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredRecords.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={readOnly ? 10 : 11} className="text-center py-8 text-muted-foreground">
                                        Записи о родившихся не найдены
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredRecords.map((r: MetricTableRecord, index: number) => (
                                    <TableRow
                                        key={r.id || index}
                                        className="hover:bg-muted/20 transition-colors border-b"
                                    >
                                        <TableCell className="text-center font-mono font-bold border-r p-2">
                                            <InlineEditCell
                                                value={r.maleNumber}
                                                onSave={(val) => handleCellChange(r.id, "maleNumber", val)}
                                                align="center"
                                                readOnly={readOnly}
                                                placeholder="—"
                                            />
                                        </TableCell>
                                        <TableCell className="text-center font-mono font-bold border-r p-2">
                                            <InlineEditCell
                                                value={r.femaleNumber}
                                                onSave={(val) => handleCellChange(r.id, "femaleNumber", val)}
                                                align="center"
                                                readOnly={readOnly}
                                                placeholder="—"
                                            />
                                        </TableCell>
                                        <TableCell className="text-center font-medium border-r p-2">
                                            <InlineEditCell
                                                value={r.month}
                                                onSave={(val) => handleCellChange(r.id, "month", val)}
                                                align="center"
                                                readOnly={readOnly}
                                                placeholder="Месяц"
                                            />
                                        </TableCell>
                                        <TableCell className="text-center font-mono border-r p-2">
                                            <InlineEditCell
                                                value={r.birthDay}
                                                onSave={(val) => handleCellChange(r.id, "birthDay", val)}
                                                align="center"
                                                readOnly={readOnly}
                                                placeholder="День"
                                            />
                                        </TableCell>
                                        <TableCell className="text-center font-mono border-r p-2">
                                            <InlineEditCell
                                                value={r.baptismDay}
                                                onSave={(val) => handleCellChange(r.id, "baptismDay", val)}
                                                align="center"
                                                readOnly={readOnly}
                                                placeholder="День"
                                            />
                                        </TableCell>
                                        <TableCell className="border-r p-2 font-serif font-bold text-sm text-center text-foreground">
                                            <InlineEditCell
                                                value={r.name}
                                                onSave={(val) => handleCellChange(r.id, "name", val)}
                                                align="center"
                                                readOnly={readOnly}
                                                placeholder="Имя..."
                                            />
                                        </TableCell>
                                        <TableCell className="border-r p-2 leading-relaxed">
                                            <InlineEditCell
                                                value={r.parents}
                                                onSave={(val) => handleCellChange(r.id, "parents", val)}
                                                multiline
                                                readOnly={readOnly}
                                                placeholder="Родители (звание, ФИО, вероисповедание)..."
                                            />
                                        </TableCell>
                                        <TableCell className="border-r p-2 leading-relaxed">
                                            <InlineEditCell
                                                value={r.godparents}
                                                onSave={(val) => handleCellChange(r.id, "godparents", val)}
                                                multiline
                                                readOnly={readOnly}
                                                placeholder="Восприемники (звание, ФИО)..."
                                            />
                                        </TableCell>
                                        <TableCell className="border-r p-2 leading-relaxed text-[11px] text-muted-foreground">
                                            <InlineEditCell
                                                value={r.priest}
                                                onSave={(val) => handleCellChange(r.id, "priest", val)}
                                                multiline
                                                readOnly={readOnly}
                                                placeholder="Кто совершал таинство..."
                                            />
                                        </TableCell>
                                        <TableCell className="border-r p-2 text-center text-muted-foreground text-[11px]">
                                            <InlineEditCell
                                                value={r.witnesses}
                                                onSave={(val) => handleCellChange(r.id, "witnesses", val)}
                                                align="center"
                                                readOnly={readOnly}
                                                placeholder="—"
                                            />
                                        </TableCell>
                                        {!readOnly && (
                                            <TableCell className="text-center p-2" onClick={(e) => e.stopPropagation()}>
                                                <div className="flex items-center justify-center gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 text-muted-foreground hover:text-foreground"
                                                        onClick={() => setEditingBirth(r)}
                                                        title="Подробная форма редактирования"
                                                    >
                                                        <Edit3 className="h-3.5 w-3.5" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                                        onClick={() => handleDeleteRecord(r.id)}
                                                        title="Удалить строку"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        )}
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                )}
            </CardContent>

            {/* ДИАЛОГ 1: Редактирование / добавление записи о рождении */}
            {(editingBirth || isAddBirthOpen) && (
                <BirthRecordDialog
                    initialData={editingBirth || {
                        id: 0,
                        maleNumber: "",
                        femaleNumber: "",
                        month: "",
                        birthDay: "",
                        baptismDay: "",
                        name: "",
                        parents: "",
                        godparents: "",
                        priest: "",
                        witnesses: "",
                    }}
                    isOpen={Boolean(editingBirth || isAddBirthOpen)}
                    onClose={() => {
                        setEditingBirth(null)
                        setIsAddBirthOpen(false)
                    }}
                    onSave={(rec) => {
                        if (editingBirth) handleUpdateRecord(rec)
                        else handleAddRecord(rec)
                    }}
                    isNew={isAddBirthOpen}
                />
            )}

            {/* ДИАЛОГ 2: Редактирование / добавление записи о браке */}
            {(editingMarriage || isAddMarriageOpen) && (
                <MarriageRecordDialog
                    initialData={editingMarriage || {
                        id: 0,
                        marriageNumber: "",
                        month: "",
                        marriageDay: "",
                        groomInfo: "",
                        groomAge: "",
                        brideInfo: "",
                        brideAge: "",
                        priest: "",
                        guarantors: "",
                        witnesses: "",
                    }}
                    isOpen={Boolean(editingMarriage || isAddMarriageOpen)}
                    onClose={() => {
                        setEditingMarriage(null)
                        setIsAddMarriageOpen(false)
                    }}
                    onSave={(rec) => {
                        if (editingMarriage) handleUpdateRecord(rec)
                        else handleAddRecord(rec)
                    }}
                    isNew={isAddMarriageOpen}
                />
            )}

            {/* ДИАЛОГ 3: Редактирование / добавление записи о смерти */}
            {(editingDeath || isAddDeathOpen) && (
                <DeathRecordDialog
                    initialData={editingDeath || {
                        id: 0,
                        maleNumber: "",
                        femaleNumber: "",
                        month: "",
                        deathDay: "",
                        burialDay: "",
                        deceasedInfo: "",
                        age: "",
                        deathCause: "",
                        confessorPriest: "",
                        burialPriest: "",
                        burialPlace: "",
                        witnesses: "",
                    }}
                    isOpen={Boolean(editingDeath || isAddDeathOpen)}
                    onClose={() => {
                        setEditingDeath(null)
                        setIsAddDeathOpen(false)
                    }}
                    onSave={(rec) => {
                        if (editingDeath) handleUpdateRecord(rec)
                        else handleAddRecord(rec)
                    }}
                    isNew={isAddDeathOpen}
                />
            )}
        </Card>
    )
}

/**
 * Диалог редактирования / добавления записи о рождении
 */
function BirthRecordDialog({
    initialData,
    isOpen,
    onClose,
    onSave,
    isNew,
}: {
    initialData: MetricTableRecord
    isOpen: boolean
    onClose: () => void
    onSave: (record: MetricTableRecord) => void
    isNew: boolean
}) {
    const [form, setForm] = useState<MetricTableRecord>({ ...initialData })

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="font-serif text-lg">
                        {isNew ? "Добавление записи о рождении" : `Редактирование записи: ${form.name || "Без имени"}`}
                    </DialogTitle>
                    <DialogDescription className="text-xs">
                        Графы соответствуют части первой «О родившихся»
                    </DialogDescription>
                </DialogHeader>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2 text-xs">
                    <div>
                        <Label className="text-xs">№ мужского пола</Label>
                        <Input
                            value={form.maleNumber}
                            onChange={(e) => setForm({ ...form, maleNumber: e.target.value })}
                            placeholder="113"
                            className="h-8 text-xs mt-1"
                        />
                    </div>
                    <div>
                        <Label className="text-xs">№ женского пола</Label>
                        <Input
                            value={form.femaleNumber}
                            onChange={(e) => setForm({ ...form, femaleNumber: e.target.value })}
                            placeholder="84"
                            className="h-8 text-xs mt-1"
                        />
                    </div>
                    <div>
                        <Label className="text-xs">Месяц</Label>
                        <Input
                            value={form.month}
                            onChange={(e) => setForm({ ...form, month: e.target.value })}
                            placeholder="Апрель"
                            className="h-8 text-xs mt-1"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <Label className="text-xs">День рождения</Label>
                            <Input
                                value={form.birthDay}
                                onChange={(e) => setForm({ ...form, birthDay: e.target.value })}
                                placeholder="24"
                                className="h-8 text-xs mt-1"
                            />
                        </div>
                        <div>
                            <Label className="text-xs">День крещения</Label>
                            <Input
                                value={form.baptismDay}
                                onChange={(e) => setForm({ ...form, baptismDay: e.target.value })}
                                placeholder="7"
                                className="h-8 text-xs mt-1"
                            />
                        </div>
                    </div>
                    <div className="sm:col-span-2">
                        <Label className="text-xs font-semibold">Имя родившегося</Label>
                        <Input
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            placeholder="Борис"
                            className="h-8 text-xs font-serif font-bold mt-1"
                        />
                    </div>
                    <div className="sm:col-span-2">
                        <Label className="text-xs">Родители (звание, ФИО, вероисповедание)</Label>
                        <Textarea
                            value={form.parents}
                            onChange={(e) => setForm({ ...form, parents: e.target.value })}
                            rows={3}
                            className="text-xs mt-1"
                        />
                    </div>
                    <div className="sm:col-span-2">
                        <Label className="text-xs">Восприемники (крёстные)</Label>
                        <Textarea
                            value={form.godparents}
                            onChange={(e) => setForm({ ...form, godparents: e.target.value })}
                            rows={2}
                            className="text-xs mt-1"
                        />
                    </div>
                    <div className="sm:col-span-2">
                        <Label className="text-xs">Кто совершал таинство крещения</Label>
                        <Input
                            value={form.priest}
                            onChange={(e) => setForm({ ...form, priest: e.target.value })}
                            className="h-8 text-xs mt-1"
                        />
                    </div>
                    <div className="sm:col-span-2">
                        <Label className="text-xs">Рукоприкладство свидетелей (по желанию)</Label>
                        <Input
                            value={form.witnesses}
                            onChange={(e) => setForm({ ...form, witnesses: e.target.value })}
                            className="h-8 text-xs mt-1"
                        />
                    </div>
                </div>

                <DialogFooter className="gap-2 sm:gap-0">
                    <Button variant="outline" size="sm" onClick={onClose} className="text-xs">
                        Отмена
                    </Button>
                    <Button size="sm" onClick={() => onSave(form)} className="text-xs">
                        Сохранить
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

/**
 * Диалог редактирования / добавления записи о браке
 */
function MarriageRecordDialog({
    initialData,
    isOpen,
    onClose,
    onSave,
    isNew,
}: {
    initialData: MetricMarriageRecord
    isOpen: boolean
    onClose: () => void
    onSave: (record: MetricMarriageRecord) => void
    isNew: boolean
}) {
    const [form, setForm] = useState<MetricMarriageRecord>({ ...initialData })

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="font-serif text-lg">
                        {isNew ? "Добавление записи о браке" : `Редактирование записи о браке №${form.marriageNumber || ""}`}
                    </DialogTitle>
                    <DialogDescription className="text-xs">
                        Графы соответствуют части второй «О бракосочетавшихся»
                    </DialogDescription>
                </DialogHeader>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 py-2 text-xs">
                    <div>
                        <Label className="text-xs">№ брака</Label>
                        <Input
                            value={form.marriageNumber}
                            onChange={(e) => setForm({ ...form, marriageNumber: e.target.value })}
                            placeholder="1"
                            className="h-8 text-xs mt-1 font-mono font-bold"
                        />
                    </div>
                    <div>
                        <Label className="text-xs">Месяц</Label>
                        <Input
                            value={form.month}
                            onChange={(e) => setForm({ ...form, month: e.target.value })}
                            placeholder="Январь"
                            className="h-8 text-xs mt-1"
                        />
                    </div>
                    <div>
                        <Label className="text-xs">День венчания</Label>
                        <Input
                            value={form.marriageDay}
                            onChange={(e) => setForm({ ...form, marriageDay: e.target.value })}
                            placeholder="16"
                            className="h-8 text-xs mt-1 font-mono"
                        />
                    </div>

                    <div className="sm:col-span-2">
                        <Label className="text-xs font-semibold">Жених (звание, ФИО, вероисповедание, брак)</Label>
                        <Textarea
                            value={form.groomInfo}
                            onChange={(e) => setForm({ ...form, groomInfo: e.target.value })}
                            rows={3}
                            placeholder="Села Никольского крестьянин Иван Васильев Смирнов..."
                            className="text-xs mt-1"
                        />
                    </div>
                    <div>
                        <Label className="text-xs font-semibold">Лета жениха (возраст)</Label>
                        <Input
                            value={form.groomAge}
                            onChange={(e) => setForm({ ...form, groomAge: e.target.value })}
                            placeholder="24"
                            className="h-8 text-xs mt-1 font-mono"
                        />
                    </div>

                    <div className="sm:col-span-2">
                        <Label className="text-xs font-semibold">Невеста (звание, ФИО, вероисповедание, брак)</Label>
                        <Textarea
                            value={form.brideInfo}
                            onChange={(e) => setForm({ ...form, brideInfo: e.target.value })}
                            rows={3}
                            placeholder="Деревни Дубровой крестьянская девица Мария Федорова Иванова..."
                            className="text-xs mt-1"
                        />
                    </div>
                    <div>
                        <Label className="text-xs font-semibold">Лета невесты (возраст)</Label>
                        <Input
                            value={form.brideAge}
                            onChange={(e) => setForm({ ...form, brideAge: e.target.value })}
                            placeholder="20"
                            className="h-8 text-xs mt-1 font-mono"
                        />
                    </div>

                    <div className="sm:col-span-3">
                        <Label className="text-xs">Кто совершал таинство</Label>
                        <Input
                            value={form.priest}
                            onChange={(e) => setForm({ ...form, priest: e.target.value })}
                            placeholder="Священник Николай Рождественский с диаконом..."
                            className="h-8 text-xs mt-1"
                        />
                    </div>

                    <div className="sm:col-span-3">
                        <Label className="text-xs">Кто были поручители (по женихе и по невесте)</Label>
                        <Textarea
                            value={form.guarantors}
                            onChange={(e) => setForm({ ...form, guarantors: e.target.value })}
                            rows={2}
                            placeholder="По женихе: крестьяне...; по невесте: крестьяне..."
                            className="text-xs mt-1"
                        />
                    </div>

                    <div className="sm:col-span-3">
                        <Label className="text-xs">Рукоприкладство свидетелей записи</Label>
                        <Input
                            value={form.witnesses}
                            onChange={(e) => setForm({ ...form, witnesses: e.target.value })}
                            className="h-8 text-xs mt-1"
                        />
                    </div>
                </div>

                <DialogFooter className="gap-2 sm:gap-0">
                    <Button variant="outline" size="sm" onClick={onClose} className="text-xs">
                        Отмена
                    </Button>
                    <Button size="sm" onClick={() => onSave(form)} className="text-xs">
                        Сохранить
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

/**
 * Диалог редактирования / добавления записи о смерти
 */
function DeathRecordDialog({
    initialData,
    isOpen,
    onClose,
    onSave,
    isNew,
}: {
    initialData: MetricDeathRecord
    isOpen: boolean
    onClose: () => void
    onSave: (record: MetricDeathRecord) => void
    isNew: boolean
}) {
    const [form, setForm] = useState<MetricDeathRecord>({ ...initialData })

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="font-serif text-lg">
                        {isNew ? "Добавление записи о смерти" : "Редактирование записи о смерти"}
                    </DialogTitle>
                    <DialogDescription className="text-xs">
                        Графы соответствуют части третьей «О умерших»
                    </DialogDescription>
                </DialogHeader>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 py-2 text-xs">
                    <div>
                        <Label className="text-xs">№ мужского пола</Label>
                        <Input
                            value={form.maleNumber}
                            onChange={(e) => setForm({ ...form, maleNumber: e.target.value })}
                            placeholder="1"
                            className="h-8 text-xs mt-1 font-mono"
                        />
                    </div>
                    <div>
                        <Label className="text-xs">№ женского пола</Label>
                        <Input
                            value={form.femaleNumber}
                            onChange={(e) => setForm({ ...form, femaleNumber: e.target.value })}
                            placeholder="1"
                            className="h-8 text-xs mt-1 font-mono"
                        />
                    </div>
                    <div>
                        <Label className="text-xs">День смерти</Label>
                        <Input
                            value={form.deathDay}
                            onChange={(e) => setForm({ ...form, deathDay: e.target.value })}
                            placeholder="5"
                            className="h-8 text-xs mt-1 font-mono"
                        />
                    </div>
                    <div>
                        <Label className="text-xs">День погребения</Label>
                        <Input
                            value={form.burialDay}
                            onChange={(e) => setForm({ ...form, burialDay: e.target.value })}
                            placeholder="7"
                            className="h-8 text-xs mt-1 font-mono"
                        />
                    </div>

                    <div className="sm:col-span-3">
                        <Label className="text-xs font-semibold">Умерший (звание, имя, отчество, фамилия)</Label>
                        <Textarea
                            value={form.deceasedInfo}
                            onChange={(e) => setForm({ ...form, deceasedInfo: e.target.value })}
                            rows={2}
                            placeholder="Деревни Березовки крестьянина Павла Семенова Смирнова сын Михаил"
                            className="text-xs mt-1"
                        />
                    </div>
                    <div>
                        <Label className="text-xs font-semibold">Лета (возраст)</Label>
                        <Input
                            value={form.age}
                            onChange={(e) => setForm({ ...form, age: e.target.value })}
                            placeholder="3 года / 48"
                            className="h-8 text-xs mt-1 font-mono"
                        />
                    </div>

                    <div className="sm:col-span-2">
                        <Label className="text-xs font-semibold">От чего умер (причина смерти)</Label>
                        <Input
                            value={form.deathCause}
                            onChange={(e) => setForm({ ...form, deathCause: e.target.value })}
                            placeholder="От младенческой / от старости / от чахотки"
                            className="h-8 text-xs mt-1"
                        />
                    </div>
                    <div className="sm:col-span-2">
                        <Label className="text-xs">Кто исповедовал и приобщал</Label>
                        <Input
                            value={form.confessorPriest}
                            onChange={(e) => setForm({ ...form, confessorPriest: e.target.value })}
                            placeholder="Священник Николай Рождественский"
                            className="h-8 text-xs mt-1"
                        />
                    </div>

                    <div className="sm:col-span-2">
                        <Label className="text-xs">Кто совершал погребение</Label>
                        <Input
                            value={form.burialPriest}
                            onChange={(e) => setForm({ ...form, burialPriest: e.target.value })}
                            placeholder="Священник Николай Рождественский с причтом"
                            className="h-8 text-xs mt-1"
                        />
                    </div>
                    <div className="sm:col-span-2">
                        <Label className="text-xs">Где погребены (кладбище)</Label>
                        <Input
                            value={form.burialPlace}
                            onChange={(e) => setForm({ ...form, burialPlace: e.target.value })}
                            placeholder="На приходском кладбище"
                            className="h-8 text-xs mt-1"
                        />
                    </div>

                    <div className="sm:col-span-4">
                        <Label className="text-xs">Рукоприкладство свидетелей</Label>
                        <Input
                            value={form.witnesses}
                            onChange={(e) => setForm({ ...form, witnesses: e.target.value })}
                            className="h-8 text-xs mt-1"
                        />
                    </div>
                </div>

                <DialogFooter className="gap-2 sm:gap-0">
                    <Button variant="outline" size="sm" onClick={onClose} className="text-xs">
                        Отмена
                    </Button>
                    <Button size="sm" onClick={() => onSave(form)} className="text-xs">
                        Сохранить
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
