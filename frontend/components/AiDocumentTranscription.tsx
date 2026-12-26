"use client"

import React, { useState, useRef, useEffect } from "react"
import {
    UploadCloud,
    FileImage,
    Sparkles,
    Copy,
    Check,
    RotateCcw,
    Loader2,
    PenTool,
    Square,
    ClipboardPaste,
    Table as TableIcon,
    FileText,
    ZoomIn,
    ZoomOut,
    Maximize2,
    BookOpen,
    Eye,
    Church,
    ScrollText,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { documentAiApi } from "@/app/api/api"
import { toast } from "@/components/ui/use-toast"
import {
    MetricTableData,
    EXAMPLE_METRIC_RECORDS,
    EXAMPLE_BIRTH_RECORDS,
    EXAMPLE_MARRIAGE_RECORDS,
    EXAMPLE_DEATH_RECORDS,
} from "@/app/types/metricTable"
import { parseMetricTranscription } from "@/lib/metricParser"
import { MetricBookTable } from "@/components/MetricBookTable"
import {
    ConfessionalTableData,
    EXAMPLE_CONFESSIONAL_RECORDS,
} from "@/app/types/confessionalTable"
import { parseConfessionalTranscription } from "@/lib/confessionalParser"
import { ConfessionalBookTable } from "@/components/ConfessionalBookTable"
import {
    RevisionTableData,
    EXAMPLE_REVISION_RECORDS,
} from "@/app/types/revisionTable"
import { parseRevisionTranscription } from "@/lib/revisionParser"
import { RevisionBookTable } from "@/components/RevisionBookTable"

interface AiDocumentTranscriptionProps {
    documentType: "metric" | "confessional" | "revision"
    documentTitle: string
    onSwitchToManual?: () => void
    onTransferMetricData?: (data: MetricTableData) => void
    onTransferConfessionalData?: (data: ConfessionalTableData) => void
    onTransferRevisionData?: (data: RevisionTableData) => void
}

export function AiDocumentTranscription({
    documentType,
    documentTitle,
    onSwitchToManual,
    onTransferMetricData,
    onTransferConfessionalData,
    onTransferRevisionData,
}: AiDocumentTranscriptionProps) {
    const [file, setFile] = useState<File | null>(null)
    const [previewUrl, setPreviewUrl] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState(false)
    const [transcription, setTranscription] = useState<string | null>(null)
    const [tableData, setTableData] = useState<MetricTableData | null>(null)
    const [confessionalData, setConfessionalData] = useState<ConfessionalTableData | null>(null)
    const [revisionData, setRevisionData] = useState<RevisionTableData | null>(null)
    const [activeTab, setActiveTab] = useState<"table" | "image" | "text">("image")
    const [copied, setCopied] = useState(false)
    const [elapsedSeconds, setElapsedSeconds] = useState(0)

    // Управление масштабированием и перемещением документа
    const [zoom, setZoom] = useState(1)
    const [pan, setPan] = useState({ x: 0, y: 0 })
    const [isDragging, setIsDragging] = useState(false)
    const dragStartRef = useRef({ x: 0, y: 0, startPanX: 0, startPanY: 0 })
    const imageContainerRef = useRef<HTMLDivElement>(null)

    const handleResetZoomAndPan = () => {
        setZoom(1)
        setPan({ x: 0, y: 0 })
    }

    const handleMouseDown = (e: React.MouseEvent) => {
        if (e.button !== 0) return
        setIsDragging(true)
        dragStartRef.current = {
            x: e.clientX,
            y: e.clientY,
            startPanX: pan.x,
            startPanY: pan.y,
        }
    }

    // Перемещение документа мышью (drag & pan)
    useEffect(() => {
        if (!isDragging) return

        const handleMouseMove = (e: MouseEvent) => {
            const dx = e.clientX - dragStartRef.current.x
            const dy = e.clientY - dragStartRef.current.y
            setPan({
                x: dragStartRef.current.startPanX + dx,
                y: dragStartRef.current.startPanY + dy,
            })
        }

        const handleMouseUp = () => {
            setIsDragging(false)
        }

        window.addEventListener("mousemove", handleMouseMove)
        window.addEventListener("mouseup", handleMouseUp)
        return () => {
            window.removeEventListener("mousemove", handleMouseMove)
            window.removeEventListener("mouseup", handleMouseUp)
        }
    }, [isDragging])

    // Масштабирование колесиком мыши в области просмотра документа
    useEffect(() => {
        const container = imageContainerRef.current
        if (!container) return

        const handleWheel = (e: WheelEvent) => {
            e.preventDefault()
            const delta = e.deltaY < 0 ? 0.15 : -0.15
            setZoom((prev) => Math.min(4, Math.max(0.5, +(prev + delta).toFixed(2))))
        }

        container.addEventListener("wheel", handleWheel, { passive: false })
        return () => {
            container.removeEventListener("wheel", handleWheel)
        }
    }, [previewUrl])

    const timerRef = useRef<NodeJS.Timeout | null>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const abortControllerRef = useRef<AbortController | null>(null)
    const resultScrollRef = useRef<HTMLDivElement>(null)

    // Автоматический скролл вниз в режиме Plain Text при стриминге
    useEffect(() => {
        if (resultScrollRef.current) {
            resultScrollRef.current.scrollTop = resultScrollRef.current.scrollHeight
        }
    }, [transcription])

    // Автоматический парсинг таблицы при обновлении расшифровки
    useEffect(() => {
        if (!transcription) return

        if (documentType === "metric") {
            const parsed = parseMetricTranscription(transcription)
            if (parsed && parsed.records.length > 0) {
                setTableData(parsed)
            }
        } else if (documentType === "confessional") {
            const parsed = parseConfessionalTranscription(transcription)
            if (parsed && parsed.records.length > 0) {
                setConfessionalData(parsed)
            }
        } else if (documentType === "revision") {
            const parsed = parseRevisionTranscription(transcription)
            if (parsed && parsed.records.length > 0) {
                setRevisionData(parsed)
            }
        }
    }, [transcription, documentType])

    const handleFileSelect = (selectedFile: File) => {
        if (!selectedFile.type.startsWith("image/")) {
            toast({
                title: "Неверный формат",
                description: "Пожалуйста, выберите файл изображения (JPG, PNG, WEBP и др.)",
                variant: "destructive",
            })
            return
        }

        if (previewUrl) {
            URL.revokeObjectURL(previewUrl)
        }

        setFile(selectedFile)
        setTranscription(null)
        setTableData(null)
        setConfessionalData(null)
        setRevisionData(null)
        setZoom(1)
        setPan({ x: 0, y: 0 })
        const objectUrl = URL.createObjectURL(selectedFile)
        setPreviewUrl(objectUrl)
        setActiveTab("image")
    }

    // Вставка из буфера обмена (Ctrl + V)
    useEffect(() => {
        const handlePaste = (e: ClipboardEvent) => {
            if (isLoading) return

            const items = e.clipboardData?.items
            if (!items) return

            for (let i = 0; i < items.length; i++) {
                const item = items[i]
                if (item.type.startsWith("image/")) {
                    const pastedFile = item.getAsFile()
                    if (pastedFile) {
                        e.preventDefault()
                        const fileName =
                            pastedFile.name && pastedFile.name !== "image.png"
                                ? pastedFile.name
                                : `clipboard_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.png`
                        const fileWithCustomName = new File([pastedFile], fileName, {
                            type: pastedFile.type || "image/png",
                        })

                        handleFileSelect(fileWithCustomName)
                        toast({
                            title: "Изображение вставлено",
                            description: `Файл "${fileName}" загружен из буфера обмена`,
                        })
                        break
                    }
                }
            }
        }

        window.addEventListener("paste", handlePaste)
        return () => {
            window.removeEventListener("paste", handlePaste)
        }
    }, [isLoading, previewUrl])

    const handlePasteFromClipboardButton = async (e: React.MouseEvent) => {
        e.stopPropagation()
        if (!navigator.clipboard?.read) {
            toast({
                title: "Вставка по кнопке",
                description: "Нажмите сочетание клавиш Ctrl + V на клавиатуре для вставки",
            })
            return
        }
        try {
            const clipboardItems = await navigator.clipboard.read()
            for (const item of clipboardItems) {
                const imageType = item.types.find((type) => type.startsWith("image/"))
                if (imageType) {
                    const blob = await item.getType(imageType)
                    const fileName = `clipboard_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.${imageType.split("/")[1] || "png"}`
                    const pastedFile = new File([blob], fileName, { type: imageType })
                    handleFileSelect(pastedFile)
                    toast({
                        title: "Изображение вставлено",
                        description: `Файл "${fileName}" загружен из буфера обмена`,
                    })
                    return
                }
            }
            toast({
                title: "Изображение не найдено",
                description: "В буфере обмена нет изображения. Скопируйте картинку и попробуйте снова (или нажмите Ctrl + V).",
                variant: "destructive",
            })
        } catch {
            toast({
                title: "Не удалось получить доступ к буферу",
                description: "Попробуйте нажать Ctrl + V на клавиатуре",
            })
        }
    }

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault()
        e.stopPropagation()
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleFileSelect(e.dataTransfer.files[0])
        }
    }

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault()
        e.stopPropagation()
    }

    const handleStop = () => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort()
            abortControllerRef.current = null
        }
        if (timerRef.current) {
            clearInterval(timerRef.current)
            timerRef.current = null
        }
        setIsLoading(false)
        toast({
            title: "Генерация остановлена",
            description: "Вывод расшифровки приостановлен",
        })
    }

    const handleTranscribe = async () => {
        if (!file) return

        setIsLoading(true)
        setTranscription("")
        setElapsedSeconds(0)

        const controller = new AbortController()
        abortControllerRef.current = controller

        timerRef.current = setInterval(() => {
            setElapsedSeconds((prev) => prev + 1)
        }, 1000)

        try {
            await documentAiApi.streamTranscribe(
                file,
                documentType,
                (chunk: string) => {
                    setTranscription((prev) => (prev ? prev + chunk : chunk))
                },
                controller.signal
            )

            toast({
                title: "Расшифровка завершена",
                description: "Документ успешно распознан нейросетью",
            })
            // При завершении открываем вкладку Таблицы
            setActiveTab("table")
        } catch (error: any) {
            if (error?.name === "AbortError") {
                return
            }
            const errorMsg = error?.message || "Ошибка соединения с сервером"
            toast({
                title: "Ошибка распознавания",
                description: errorMsg,
                variant: "destructive",
            })
        } finally {
            if (timerRef.current) {
                clearInterval(timerRef.current)
                timerRef.current = null
            }
            abortControllerRef.current = null
            setIsLoading(false)
        }
    }

    const handleCopy = () => {
        if (!transcription) return
        navigator.clipboard.writeText(transcription)
        setCopied(true)
        toast({
            title: "Скопировано",
            description: "Текст расшифровки скопирован в буфер обмена",
        })
        setTimeout(() => setCopied(false), 2000)
    }

    const handleReset = () => {
        if (isLoading) {
            handleStop()
        }
        setFile(null)
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl)
        }
        setPreviewUrl(null)
        setTranscription(null)
        setTableData(null)
        setConfessionalData(null)
        setRevisionData(null)
        setZoom(1)
        setPan({ x: 0, y: 0 })
        if (fileInputRef.current) {
            fileInputRef.current.value = ""
        }
        setActiveTab("image")
    }

    const handleLoadSample = (sampleType: "births" | "marriages" | "deaths" | "confessional" | "revision" = "births") => {
        if (documentType === "confessional" || sampleType === "confessional") {
            setConfessionalData(EXAMPLE_CONFESSIONAL_RECORDS)
            setActiveTab("table")
            toast({
                title: "Образец: Исповедная ведомость",
                description: "Эталонные данные исторической исповедной ведомости загружены в таблицу",
            })
            return
        }

        if (documentType === "revision" || sampleType === "revision") {
            setRevisionData(EXAMPLE_REVISION_RECORDS)
            setActiveTab("table")
            toast({
                title: "Образец: Ревизская сказка (X ревизия)",
                description: "Эталонные данные подушной переписи загружены в таблицу",
            })
            return
        }

        let sample: MetricTableData = EXAMPLE_BIRTH_RECORDS
        let title = "Образец: О родившихся (1905 г.)"
        if (sampleType === "marriages") {
            sample = EXAMPLE_MARRIAGE_RECORDS
            title = "Образец: О бракосочетавшихся (Часть 2)"
        } else if (sampleType === "deaths") {
            sample = EXAMPLE_DEATH_RECORDS
            title = "Образец: О умерших (Часть 3)"
        }

        setTableData(sample)
        setActiveTab("table")
        toast({
            title,
            description: "Эталонные данные исторической метрической книги загружены в таблицу",
        })
    }

    return (
        <div className="w-full space-y-4">
            {/* Минималистичная компактная верхняя панель */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-card border rounded-xl shadow-sm">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg text-primary">
                        <Sparkles className="h-5 w-5" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="font-semibold text-base leading-tight">ИИ-распознавание</h2>
                            <Badge variant="outline" className="text-[11px] font-normal">
                                {documentTitle}
                            </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            {file ? `${file.name} (${(file.size / 1024 / 1024).toFixed(2)} МБ)` : "Загрузите документ или вставьте изображение (Ctrl + V)"}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {/* Скрытый инпут для выбора файла с диска */}
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                                handleFileSelect(e.target.files[0])
                            }
                        }}
                    />

                    {/* Кнопка Очистить: неактивна, пока нет действий */}
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleReset}
                        disabled={(!file && !transcription && !tableData && !confessionalData && !revisionData) || isLoading}
                        className="h-9 text-xs gap-1.5 text-muted-foreground hover:text-destructive"
                    >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Очистить
                    </Button>

                    {/* Кнопка Распознать: неактивна, пока нет файла / действий */}
                    {!isLoading ? (
                        <Button
                            onClick={handleTranscribe}
                            size="sm"
                            disabled={!file}
                            className="h-9 gap-1.5 text-xs font-semibold shadow-sm"
                        >
                            <Sparkles className="h-3.5 w-3.5" />
                            {transcription ? "Распознать заново" : "Распознать"}
                        </Button>
                    ) : (
                        <Button
                            onClick={handleStop}
                            variant="destructive"
                            size="sm"
                            className="h-9 gap-1.5 text-xs font-semibold shadow-sm"
                        >
                            <Square className="h-3.5 w-3.5 fill-current" />
                            Остановить ({elapsedSeconds}с)
                        </Button>
                    )}
                </div>
            </div>

            {/* Основная панель с 3-мя постоянными вкладками: Таблица | Изображение | Текст */}
            <Tabs
                value={activeTab}
                onValueChange={(v) => setActiveTab(v as any)}
                className="w-full space-y-3"
            >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-2">
                    {/* Три вкладки: Таблица | Изображение | Текст */}
                    <TabsList className="grid grid-cols-3 w-full sm:w-[420px] bg-muted/60 p-1">
                        <TabsTrigger value="table" className="gap-2 text-xs sm:text-sm font-medium">
                            <TableIcon className="h-4 w-4" />
                            <span>Таблица</span>
                            {documentType === "metric" && tableData && tableData.records.length > 0 && (
                                <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 py-0 h-4 font-mono">
                                    {tableData.records.length}
                                </Badge>
                            )}
                            {documentType === "confessional" && confessionalData && confessionalData.records.length > 0 && (
                                <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 py-0 h-4 font-mono">
                                    {confessionalData.records.length}
                                </Badge>
                            )}
                            {documentType === "revision" && revisionData && revisionData.records.length > 0 && (
                                <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 py-0 h-4 font-mono">
                                    {revisionData.records.length}
                                </Badge>
                            )}
                        </TabsTrigger>
                        <TabsTrigger value="image" className="gap-2 text-xs sm:text-sm font-medium">
                            <FileImage className="h-4 w-4" />
                            <span>Изображение</span>
                            {file && (
                                <span className="w-1.5 h-1.5 rounded-full bg-primary ml-0.5" title="Документ загружен" />
                            )}
                        </TabsTrigger>
                        <TabsTrigger value="text" className="gap-2 text-xs sm:text-sm font-medium">
                            <FileText className="h-4 w-4" />
                            <span>Текст</span>
                            {isLoading && (
                                <Loader2 className="h-3 w-3 animate-spin ml-1 text-primary" />
                            )}
                        </TabsTrigger>
                    </TabsList>

                    {/* Индикатор статуса распознавания */}
                    {isLoading && (
                        <div className="flex items-center gap-1.5 text-xs text-primary font-medium bg-primary/10 px-3 py-1 rounded-full animate-pulse self-start sm:self-auto">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ИИ распознает рукописный текст... ({elapsedSeconds}с)
                        </div>
                    )}
                </div>

                {/* ВКЛАДКА 1: ТАБЛИЦА (с возможностью редактирования) */}
                <TabsContent value="table" className="mt-0 focus-visible:outline-none">
                    {documentType === "metric" && tableData && tableData.records.length > 0 ? (
                        <MetricBookTable
                            data={tableData}
                            onDataChange={setTableData}
                            onTransferToForm={onTransferMetricData}
                            previewImageUrl={previewUrl}
                        />
                    ) : documentType === "confessional" && confessionalData && confessionalData.records.length > 0 ? (
                        <ConfessionalBookTable
                            data={confessionalData}
                            onDataChange={setConfessionalData}
                            onTransferToForm={onTransferConfessionalData}
                            previewImageUrl={previewUrl}
                        />
                    ) : documentType === "revision" && revisionData && revisionData.records.length > 0 ? (
                        <RevisionBookTable
                            data={revisionData}
                            onDataChange={setRevisionData}
                            onTransferToForm={onTransferRevisionData}
                            previewImageUrl={previewUrl}
                        />
                    ) : (
                        <div className="border border-dashed rounded-xl p-12 text-center bg-card/60 space-y-3">
                            <TableIcon className="h-10 w-10 mx-auto text-muted-foreground/30" />
                            <h4 className="font-semibold text-base">Таблица пока не заполнена</h4>
                            <p className="text-xs text-muted-foreground max-w-md mx-auto">
                                {file
                                    ? "Документ загружен. Нажмите кнопку «Распознать» в правом верхнем углу для обработки страницы нейросетью."
                                    : `Загрузите документ во вкладке «Изображение» или откройте образец (${
                                          documentType === "metric"
                                              ? "метрической книги"
                                              : documentType === "confessional"
                                              ? "исповедной ведомости"
                                              : "ревизской сказки"
                                      }).`}
                            </p>
                            <div className="flex flex-wrap justify-center gap-2 pt-2">
                                {!file && (
                                    <>
                                        <Button
                                            variant="default"
                                            size="sm"
                                            onClick={() => fileInputRef.current?.click()}
                                            className="gap-1.5 text-xs shadow-sm"
                                        >
                                            <UploadCloud className="h-3.5 w-3.5" />
                                            Выбрать документ
                                        </Button>
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            onClick={handlePasteFromClipboardButton}
                                            className="gap-1.5 text-xs"
                                        >
                                            <ClipboardPaste className="h-3.5 w-3.5 text-primary" />
                                            Вставить из буфера (Ctrl + V)
                                        </Button>
                                    </>
                                )}
                                {file && !isLoading && (
                                    <Button
                                        onClick={handleTranscribe}
                                        size="sm"
                                        className="gap-1.5 text-xs"
                                    >
                                        <Sparkles className="h-3.5 w-3.5" />
                                        Запустить распознавание
                                    </Button>
                                )}
                                {documentType === "metric" && (
                                    <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
                                        <span className="text-xs text-muted-foreground mr-1">Образцы:</span>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleLoadSample("births")}
                                            className="gap-1 text-xs h-8"
                                        >
                                            <BookOpen className="h-3 w-3 text-primary" />
                                            О родившихся
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleLoadSample("marriages")}
                                            className="gap-1 text-xs h-8"
                                        >
                                            <BookOpen className="h-3 w-3 text-primary" />
                                            О бракосочетавшихся
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleLoadSample("deaths")}
                                            className="gap-1 text-xs h-8"
                                        >
                                            <BookOpen className="h-3 w-3 text-primary" />
                                            О умерших
                                        </Button>
                                    </div>
                                )}
                                {documentType === "confessional" && (
                                    <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleLoadSample("confessional")}
                                            className="gap-1 text-xs h-8"
                                        >
                                            <Church className="h-3.5 w-3.5 text-amber-600" />
                                            Загрузить образец исповедной ведомости
                                        </Button>
                                    </div>
                                )}
                                {documentType === "revision" && (
                                    <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleLoadSample("revision")}
                                            className="gap-1 text-xs h-8"
                                        >
                                            <ScrollText className="h-3.5 w-3.5 text-emerald-600" />
                                            Загрузить образец ревизской сказки (1858 г.)
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </TabsContent>

                {/* ВКЛАДКА 2: ИЗОБРАЖЕНИЕ (только документ с инструментами зума и кнопками выбора в поле) */}
                <TabsContent value="image" className="mt-0 focus-visible:outline-none">
                    {!previewUrl ? (
                        <div
                            onDrop={handleDrop}
                            onDragOver={handleDragOver}
                            onClick={() => fileInputRef.current?.click()}
                            className="border-2 border-dashed border-muted-foreground/25 hover:border-primary/60 rounded-xl p-12 flex flex-col items-center justify-center text-center cursor-pointer transition-all bg-card/50 hover:bg-muted/20 min-h-[420px]"
                        >
                            <div className="p-4 bg-primary/10 rounded-full mb-3 text-primary">
                                <UploadCloud className="h-8 w-8" />
                            </div>
                            <h3 className="font-semibold text-base mb-1">
                                Перетащите документ сюда или нажмите для выбора
                            </h3>
                            <p className="text-xs text-muted-foreground max-w-sm mb-4">
                                Поддерживаются документы в JPG, PNG, WEBP любого разрешения
                            </p>
                            <div
                                className="flex flex-wrap items-center justify-center gap-2"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <Button
                                    type="button"
                                    variant="default"
                                    size="sm"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="text-xs gap-1.5 shadow-sm"
                                >
                                    <UploadCloud className="h-3.5 w-3.5" />
                                    Выбрать документ
                                </Button>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    onClick={handlePasteFromClipboardButton}
                                    className="text-xs gap-1.5"
                                >
                                    <ClipboardPaste className="h-3.5 w-3.5 text-primary" />
                                    Вставить из буфера (Ctrl + V)
                                </Button>
                                {documentType === "metric" && (
                                    <div className="flex flex-wrap items-center justify-center gap-1 pt-1">
                                        <span className="text-xs text-muted-foreground mr-1">Образцы:</span>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleLoadSample("births")}
                                            className="text-xs gap-1 h-7"
                                        >
                                            <BookOpen className="h-3 w-3 text-primary" />
                                            Рождения
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleLoadSample("marriages")}
                                            className="text-xs gap-1 h-7"
                                        >
                                            <BookOpen className="h-3 w-3 text-primary" />
                                            Браки
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleLoadSample("deaths")}
                                            className="text-xs gap-1 h-7"
                                        >
                                            <BookOpen className="h-3 w-3 text-primary" />
                                            Смерти
                                        </Button>
                                    </div>
                                )}
                                {documentType === "confessional" && (
                                    <div className="flex flex-wrap items-center justify-center gap-1 pt-1">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleLoadSample("confessional")}
                                            className="text-xs gap-1 h-7"
                                        >
                                            <Church className="h-3.5 w-3.5 text-amber-600" />
                                            Образец ведомости
                                        </Button>
                                    </div>
                                )}
                                {documentType === "revision" && (
                                    <div className="flex flex-wrap items-center justify-center gap-1 pt-1">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleLoadSample("revision")}
                                            className="text-xs gap-1 h-7"
                                        >
                                            <ScrollText className="h-3.5 w-3.5 text-emerald-600" />
                                            Образец сказки
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <Card className="border shadow-sm overflow-hidden bg-card">
                            {/* Панель инструментов просмотра документа */}
                            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b bg-muted/20 text-xs">
                                <div className="flex items-center gap-2 text-muted-foreground font-medium">
                                    <FileImage className="h-4 w-4 text-primary" />
                                    <span className="truncate max-w-[220px] sm:max-w-xs">{file?.name || "Оригинальный документ"}</span>
                                    <span className="text-[11px] font-mono">
                                        ({Math.round(zoom * 100)}%)
                                    </span>
                                </div>

                                <div className="flex items-center gap-2">
                                    {/* Масштабирование */}
                                    <div className="flex items-center gap-0.5 border rounded-md p-0.5 bg-background">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-6 w-6 text-muted-foreground hover:text-foreground"
                                            onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
                                            title="Уменьшить"
                                        >
                                            <ZoomOut className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="h-6 px-1.5 text-[11px] font-mono min-w-[42px]"
                                            onClick={handleResetZoomAndPan}
                                            title="Сбросить масштаб и положение (100%)"
                                        >
                                            {Math.round(zoom * 100)}%
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-6 w-6 text-muted-foreground hover:text-foreground"
                                            onClick={() => setZoom((z) => Math.min(4, +(z + 0.25).toFixed(2)))}
                                            title="Увеличить"
                                        >
                                            <ZoomIn className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>

                                    {/* Кнопки в поле снизу */}
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={isLoading}
                                        className="h-7 px-2 text-xs gap-1"
                                    >
                                        <UploadCloud className="h-3 w-3 text-primary" />
                                        Сменить документ
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={handlePasteFromClipboardButton}
                                        disabled={isLoading}
                                        className="h-7 px-2 text-xs gap-1"
                                    >
                                        <ClipboardPaste className="h-3 w-3 text-primary" />
                                        Вставить (Ctrl+V)
                                    </Button>
                                </div>
                            </div>

                            {/* Область изображения документа */}
                            <div
                                ref={imageContainerRef}
                                onMouseDown={handleMouseDown}
                                className={`p-4 bg-muted/10 min-h-[500px] max-h-[750px] overflow-hidden flex items-center justify-center select-none relative ${
                                    isDragging ? "cursor-grabbing" : "cursor-grab"
                                }`}
                                title="Зажмите левую кнопку мыши для перемещения документа, крутите колесико для зума"
                            >
                                <div
                                    className="transition-transform duration-75 ease-out origin-center inline-block will-change-transform"
                                    style={{
                                        transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                                    }}
                                >
                                    <img
                                        src={previewUrl}
                                        alt="Документ"
                                        draggable={false}
                                        className="max-w-full h-auto object-contain rounded shadow border pointer-events-none select-none"
                                    />
                                </div>
                            </div>
                        </Card>
                    )}
                </TabsContent>

                {/* ВКЛАДКА 3: ТЕКСТ (минималистичный чистый текст расшифровки) */}
                <TabsContent value="text" className="mt-0 focus-visible:outline-none">
                    <Card className="border shadow-sm overflow-hidden bg-card">
                        <div className="flex items-center justify-between px-4 py-2 border-b bg-muted/20 text-xs">
                            <span className="font-semibold text-muted-foreground">
                                Текстовый вывод нейросети (Plain text)
                            </span>
                            {transcription && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleCopy}
                                    className="h-7 gap-1 text-xs"
                                >
                                    {copied ? (
                                        <>
                                            <Check className="h-3 w-3 text-green-600" />
                                            Скопировано
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="h-3 w-3" />
                                            Копировать текст
                                        </>
                                    )}
                                </Button>
                            )}
                        </div>

                        <div
                            ref={resultScrollRef}
                            className="p-4 min-h-[400px] max-h-[650px] overflow-y-auto font-mono text-xs sm:text-sm leading-relaxed bg-muted/15"
                        >
                            {transcription ? (
                                <div className="whitespace-pre-wrap select-text">
                                    {transcription}
                                    {isLoading && (
                                        <span className="inline-block w-2 h-4 ml-1 bg-primary animate-pulse align-middle" />
                                    )}
                                </div>
                            ) : (
                                <div className="p-12 text-center text-muted-foreground text-xs space-y-1">
                                    {isLoading ? (
                                        <div className="flex items-center justify-center gap-2">
                                            <Loader2 className="h-4 w-4 animate-spin text-primary" />
                                            <span>Ожидание первого ответа от нейросети...</span>
                                        </div>
                                    ) : (
                                        <p>Текст расшифровки появится здесь после запуска распознавания</p>
                                    )}
                                </div>
                            )}
                        </div>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}
