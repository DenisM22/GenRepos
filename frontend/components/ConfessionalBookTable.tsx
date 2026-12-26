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
    ConfessionalTableData,
    ConfessionalTableRecord,
    EXAMPLE_CONFESSIONAL_RECORDS,
} from "@/app/types/confessionalTable"
import {
    BookOpen,
    Copy,
    Check,
    Download,
    Plus,
    Search,
    Trash2,
    ArrowRightCircle,
    Church,
    Users,
    FileSpreadsheet,
    HelpCircle,
} from "lucide-react"
import { toast } from "@/components/ui/use-toast"

interface ConfessionalBookTableProps {
    data: ConfessionalTableData
    onDataChange?: (updated: ConfessionalTableData) => void
    onTransferToForm?: (data: ConfessionalTableData) => void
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

export function ConfessionalBookTable({
    data,
    onDataChange,
    onTransferToForm,
    readOnly = false,
    previewImageUrl,
}: ConfessionalBookTableProps) {
    const [searchQuery, setSearchQuery] = useState("")
    const [records, setRecords] = useState<ConfessionalTableRecord[]>(data.records || [])
    const [copied, setCopied] = useState(false)

    useEffect(() => {
        setRecords(data.records || [])
    }, [data])

    const handleRecordCellChange = (id: string | number, field: keyof ConfessionalTableRecord, value: string) => {
        const updated = records.map((r) => {
            if (r.id === id) {
                const newRecord = { ...r, [field]: value }
                // Если изменили имя или фамилию, обновляем personInfo при необходимости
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
            description: "Строка удалена из таблицы",
        })
    }

    const handleAddRecord = () => {
        const lastRecord = records[records.length - 1]
        const nextId = records.length > 0 ? Math.max(...records.map((r) => Number(r.id) || 0)) + 1 : 1
        const newRecord: ConfessionalTableRecord = {
            id: nextId,
            householdNumber: lastRecord?.householdNumber || "1",
            maleNumber: "",
            femaleNumber: "",
            personInfo: "Новая персона",
            firstName: "Имя",
            lastName: lastRecord?.lastName || "Фамилия",
            middleName: "",
            gender: "MALE",
            familyStatus: "член семьи",
            socialStatus: lastRecord?.socialStatus || "крестьяне",
            maleAge: "30",
            femaleAge: "",
            confessedAndCommuned: "был",
            confessedOnly: "",
            notConfessed: "",
        }

        const updated = [...records, newRecord]
        setRecords(updated)
        if (onDataChange) {
            onDataChange({ ...data, records: updated })
        }
        toast({
            title: "Запись добавлена",
            description: "В таблицу добавлена новая пустая строка. Кликните по любой ячейке для редактирования.",
        })
    }

    const handleExportCSV = () => {
        const headers = [
            "№ двора",
            "Счет муж.",
            "Счет жен.",
            "Фамилия",
            "Имя",
            "Отчество",
            "Пол",
            "Степень родства",
            "Сословие",
            "Возраст муж.",
            "Возраст жен.",
            "Исповедь и причастие",
            "Не были (причина)",
            "Полный текст записи",
        ]

        const rows = records.map((r) => [
            r.householdNumber,
            r.maleNumber,
            r.femaleNumber,
            r.lastName,
            r.firstName,
            r.middleName,
            r.gender === "MALE" ? "Муж." : "Жен.",
            r.familyStatus,
            r.socialStatus,
            r.maleAge,
            r.femaleAge,
            r.confessedAndCommuned,
            r.notConfessed,
            `"${(r.personInfo || "").replace(/"/g, '""')}"`,
        ])

        const csvContent = "\uFEFF" + [headers.join(";"), ...rows.map((row) => row.join(";"))].join("\n")
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
        const url = URL.createObjectURL(blob)
        const link = document.createElement("a")
        link.setAttribute("href", url)
        link.setAttribute("download", `Исповедная_ведомость_${data.year || "1860"}.csv`)
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)

        toast({
            title: "Экспорт в CSV завершен",
            description: `Файл с ${records.length} записями успешно скачан`,
        })
    }

    const handleCopyTSV = () => {
        const headers = [
            "Двор",
            "Муж.№",
            "Жен.№",
            "Персона",
            "Муж.возраст",
            "Жен.возраст",
            "Исповедь",
            "Причина небытия",
        ]
        const rows = records.map((r) => [
            r.householdNumber,
            r.maleNumber,
            r.femaleNumber,
            r.personInfo || `${r.lastName} ${r.firstName} ${r.middleName}`.trim(),
            r.maleAge,
            r.femaleAge,
            r.confessedAndCommuned,
            r.notConfessed,
        ])
        const text = [headers.join("\t"), ...rows.map((row) => row.join("\t"))].join("\n")
        navigator.clipboard.writeText(text)
        setCopied(true)
        toast({
            title: "Скопировано",
            description: "Данные скопированы в буфер (можно вставить в Excel/Таблицы)",
        })
        setTimeout(() => setCopied(false), 2000)
    }

    // Фильтрация
    const filteredRecords = records.filter((r) => {
        if (!searchQuery.trim()) return true
        const q = searchQuery.toLowerCase()
        return (
            (r.householdNumber && r.householdNumber.includes(q)) ||
            (r.personInfo && r.personInfo.toLowerCase().includes(q)) ||
            (r.lastName && r.lastName.toLowerCase().includes(q)) ||
            (r.firstName && r.firstName.toLowerCase().includes(q)) ||
            (r.middleName && r.middleName.toLowerCase().includes(q)) ||
            (r.socialStatus && r.socialStatus.toLowerCase().includes(q)) ||
            (r.familyStatus && r.familyStatus.toLowerCase().includes(q)) ||
            (r.maleAge && r.maleAge.includes(q)) ||
            (r.femaleAge && r.femaleAge.includes(q))
        )
    })

    // Статистика
    const totalHouseholds = new Set(records.map((r) => r.householdNumber).filter(Boolean)).size
    const totalMales = records.filter((r) => r.gender === "MALE" || r.maleNumber || r.maleAge).length
    const totalFemales = records.filter((r) => r.gender === "FEMALE" || r.femaleNumber || r.femaleAge).length
    const totalConfessed = records.filter((r) => /был|была/i.test(r.confessedAndCommuned)).length

    return (
        <Card className="w-full border shadow-sm bg-card overflow-hidden">
            <CardHeader className="p-4 sm:p-5 border-b bg-muted/20">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                                <Church className="h-5 w-5" />
                            </div>
                            <CardTitle className="text-lg sm:text-xl font-bold tracking-tight">
                                {data.documentTitle || "Исповедная ведомость"}
                            </CardTitle>
                            {data.year && (
                                <Badge variant="secondary" className="font-mono text-xs">
                                    {data.year} г.
                                </Badge>
                            )}
                            <Badge variant="outline" className="text-xs font-normal">
                                Формуляр 1737–1917 гг.
                            </Badge>
                        </div>
                        <CardDescription className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 pt-1">
                            {data.parish && <span>Приход: <strong>{data.parish}</strong></span>}
                            {data.settlement && <span>Селение: <strong>{data.settlement}</strong></span>}
                            {data.diocese && <span>Епархия: <strong>{data.diocese}</strong></span>}
                            <span className="text-primary/80">
                                ✎ Нажмите на любую ячейку таблицы для мгновенного редактирования
                            </span>
                        </CardDescription>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {onTransferToForm && (
                            <Button
                                size="sm"
                                onClick={() => onTransferToForm({ ...data, records })}
                                className="h-9 gap-1.5 text-xs font-semibold shadow-sm bg-primary hover:bg-primary/90 text-primary-foreground"
                            >
                                <ArrowRightCircle className="h-4 w-4" />
                                <span>Перенести в форму ({records.length})</span>
                            </Button>
                        )}
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleCopyTSV}
                            className="h-9 gap-1.5 text-xs"
                            title="Скопировать для Excel"
                        >
                            {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                            <span>Копировать</span>
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleExportCSV}
                            className="h-9 gap-1.5 text-xs"
                            title="Скачать таблицу в CSV формате"
                        >
                            <Download className="h-3.5 w-3.5" />
                            <span>CSV</span>
                        </Button>
                        {!readOnly && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleAddRecord}
                                className="h-9 gap-1.5 text-xs"
                            >
                                <Plus className="h-3.5 w-3.5" />
                                <span>Добавить строку</span>
                            </Button>
                        )}
                    </div>
                </div>

                {/* Поиск и сводка */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 mt-2 border-t text-xs">
                    <div className="relative w-full sm:w-72">
                        <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                        <Input
                            placeholder="Поиск по фамилии, имени, двору..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="h-8 pl-8 text-xs bg-background"
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-muted-foreground">
                        <span>Всего душ: <strong className="text-foreground">{records.length}</strong></span>
                        <span>•</span>
                        <span>Дворов: <strong className="text-foreground">{totalHouseholds}</strong></span>
                        <span>•</span>
                        <span>Мужчин: <strong className="text-foreground">{totalMales}</strong></span>
                        <span>•</span>
                        <span>Женщин: <strong className="text-foreground">{totalFemales}</strong></span>
                        <span>•</span>
                        <span>Были у исповеди: <strong className="text-green-700 dark:text-green-400">{totalConfessed}</strong></span>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="p-0">
                <div className="overflow-x-auto max-h-[620px] overflow-y-auto">
                    <Table className="text-xs border-collapse">
                        {/* Историческая дореволюционная шапка исповедной ведомости */}
                        <TableHeader className="bg-muted/40 sticky top-0 z-10 shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
                            <TableRow className="border-b text-center text-[11px] font-semibold text-muted-foreground">
                                <TableHead rowSpan={2} className="w-14 text-center border-r font-medium p-2">
                                    № двора/ дома
                                </TableHead>
                                <TableHead colSpan={2} className="text-center border-r font-medium p-2 bg-muted/60">
                                    Число людей
                                </TableHead>
                                <TableHead rowSpan={2} className="min-w-[280px] text-left border-r font-medium p-2">
                                    Кто именно токмо какого звания, их имена, отчества, фамилии и степень родства
                                </TableHead>
                                <TableHead colSpan={2} className="text-center border-r font-medium p-2 bg-muted/60">
                                    Лѣта отъ рожденія
                                </TableHead>
                                <TableHead rowSpan={2} className="min-w-[120px] text-center border-r font-medium p-2">
                                    Были у исповеди и Св. Причастия
                                </TableHead>
                                <TableHead rowSpan={2} className="min-w-[140px] text-left border-r font-medium p-2">
                                    Которые же не исповедались (причина)
                                </TableHead>
                                {!readOnly && (
                                    <TableHead rowSpan={2} className="w-10 text-center font-medium p-2">
                                        
                                    </TableHead>
                                )}
                            </TableRow>
                            <TableRow className="border-b text-center text-[10px] text-muted-foreground bg-muted/30">
                                <TableHead className="w-12 text-center border-r p-1 font-normal">Муж.</TableHead>
                                <TableHead className="w-12 text-center border-r p-1 font-normal">Жен.</TableHead>
                                <TableHead className="w-14 text-center border-r p-1 font-normal">Муж.</TableHead>
                                <TableHead className="w-14 text-center border-r p-1 font-normal">Жен.</TableHead>
                            </TableRow>
                        </TableHeader>

                        <TableBody>
                            {filteredRecords.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={9} className="text-center py-10 text-muted-foreground">
                                        {searchQuery ? "По запросу ничего не найдено" : "Нет записей"}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredRecords.map((r, index) => {
                                    const isFemale = r.gender === "FEMALE"
                                    return (
                                        <TableRow
                                            key={r.id || index}
                                            className="hover:bg-muted/30 border-b transition-colors group"
                                        >
                                            {/* № двора */}
                                            <TableCell className="p-1 border-r text-center font-mono">
                                                <InlineEditCell
                                                    value={r.householdNumber}
                                                    align="center"
                                                    onSave={(val) => handleRecordCellChange(r.id, "householdNumber", val)}
                                                    readOnly={readOnly}
                                                />
                                            </TableCell>

                                            {/* Счет: муж. */}
                                            <TableCell className="p-1 border-r text-center font-mono text-blue-700 dark:text-blue-400">
                                                <InlineEditCell
                                                    value={r.maleNumber}
                                                    align="center"
                                                    onSave={(val) => handleRecordCellChange(r.id, "maleNumber", val)}
                                                    readOnly={readOnly}
                                                />
                                            </TableCell>

                                            {/* Счет: жен. */}
                                            <TableCell className="p-1 border-r text-center font-mono text-rose-700 dark:text-rose-400">
                                                <InlineEditCell
                                                    value={r.femaleNumber}
                                                    align="center"
                                                    onSave={(val) => handleRecordCellChange(r.id, "femaleNumber", val)}
                                                    readOnly={readOnly}
                                                />
                                            </TableCell>

                                            {/* Звание, имя, отчество, фамилия, родство */}
                                            <TableCell className="p-2 border-r">
                                                <div className="space-y-1">
                                                    <InlineEditCell
                                                        value={r.personInfo}
                                                        multiline
                                                        className="font-medium text-foreground leading-snug"
                                                        onSave={(val) => handleRecordCellChange(r.id, "personInfo", val)}
                                                        readOnly={readOnly}
                                                    />
                                                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground pt-0.5">
                                                        <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 font-normal">
                                                            {r.familyStatus || (isFemale ? "жена" : "глава")}
                                                        </Badge>
                                                        {r.socialStatus && (
                                                            <span className="text-muted-foreground/80">
                                                                {r.socialStatus}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </TableCell>

                                            {/* Лета: муж. */}
                                            <TableCell className="p-1 border-r text-center font-mono">
                                                <InlineEditCell
                                                    value={r.maleAge}
                                                    align="center"
                                                    onSave={(val) => handleRecordCellChange(r.id, "maleAge", val)}
                                                    readOnly={readOnly}
                                                />
                                            </TableCell>

                                            {/* Лета: жен. */}
                                            <TableCell className="p-1 border-r text-center font-mono">
                                                <InlineEditCell
                                                    value={r.femaleAge}
                                                    align="center"
                                                    onSave={(val) => handleRecordCellChange(r.id, "femaleAge", val)}
                                                    readOnly={readOnly}
                                                />
                                            </TableCell>

                                            {/* Были у исповеди */}
                                            <TableCell className="p-1 border-r text-center">
                                                <InlineEditCell
                                                    value={r.confessedAndCommuned}
                                                    align="center"
                                                    className={/был|была/i.test(r.confessedAndCommuned) ? "text-green-700 dark:text-green-400 font-medium" : ""}
                                                    onSave={(val) => handleRecordCellChange(r.id, "confessedAndCommuned", val)}
                                                    readOnly={readOnly}
                                                />
                                            </TableCell>

                                            {/* Не были / причина */}
                                            <TableCell className="p-1 border-r text-left">
                                                <InlineEditCell
                                                    value={r.notConfessed}
                                                    className="text-muted-foreground text-[11px]"
                                                    onSave={(val) => handleRecordCellChange(r.id, "notConfessed", val)}
                                                    readOnly={readOnly}
                                                />
                                            </TableCell>

                                            {/* Удаление строки */}
                                            {!readOnly && (
                                                <TableCell className="p-1 text-center">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => handleDeleteRecord(r.id)}
                                                        className="h-7 w-7 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                                                        title="Удалить строку"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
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
            </CardContent>
        </Card>
    )
}
