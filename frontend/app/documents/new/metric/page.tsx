"use client"

import React, {useCallback, useState} from "react"
import {useRouter} from "next/navigation"
import {AnimatePresence, motion} from "framer-motion"
import {
    Baby,
    Calendar,
    Check,
    ChevronLeft,
    ChevronRight,
    Church,
    FileText,
    Heart,
    Plus,
    Save,
    Skull,
    Sparkles,
} from "lucide-react"
import Header from "@/components/header"
import {Button} from "@/components/ui/button"
import {Input} from "@/components/ui/input"
import {Label} from "@/components/ui/label"
import {Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle} from "@/components/ui/card"
import {ScrollArea} from "@/components/ui/scroll-area"
import {BirthRecord, DeathRecord, FuzzyDate, MarriageRecord, MetricDocument, Parish,} from "@/app/types/models"
import {BirthRecordForm} from "@/components/BirthRecordForm"
import {MarriageRecordForm} from "@/components/MarriageRecordForm"
import {autocompleteApi, metricDocumentApi} from "@/app/api/api";
import {DeathRecordForm} from "@/components/DeathRecordForm";
import {toast} from "@/components/ui/use-toast";
import {AxiosError} from "axios";
import {AiDocumentTranscription} from "@/components/AiDocumentTranscription"
import {MetricTableData} from "@/app/types/metricTable"
import {
    convertTableRecordToBirthRecord,
    convertTableRecordToMarriageRecord,
    convertTableRecordToDeathRecord,
} from "@/lib/metricParser"
import {MetricBookTable} from "@/components/MetricBookTable"
import {LayoutGrid, Table as TableIcon} from "lucide-react"

// Шаги процесса добавления документа
const steps = [
    {id: 1, title: "Основная информация", icon: FileText},
    {id: 2, title: "Записи рождения", icon: Baby},
    {id: 3, title: "Записи брака", icon: Heart},
    {id: 4, title: "Записи смерти", icon: Skull},
    {id: 5, title: "Подтверждение", icon: Check},
]

export default function AddDocument() {
    const router = useRouter()
    const [inputMode, setInputMode] = useState<"manual" | "ai">("manual")
    const [step, setStep] = useState(1)
    const [direction, setDirection] = useState(0)

    const [document, setDocument] = useState<MetricDocument>({
        birthRecords: [],
        marriageRecords: [],
        deathRecords: [],
    })
    const [parishes, setParishes] = useState<Parish[]>([])
    const [recordsViewMode, setRecordsViewMode] = useState<"cards" | "table">("cards")

    // Перенос распознанных данных из ИИ-таблицы в форму
    const handleTransferFromAi = (metricData: MetricTableData) => {
        const recordType = metricData.recordType || "births"
        let targetStep = 2
        let count = 0
        let recordLabel = "записей о рождении"

        if (recordType === "marriages") {
            const rawRecords =
                metricData.marriageRecords && metricData.marriageRecords.length > 0
                    ? metricData.marriageRecords
                    : (metricData.records as any[]) || []
            const converted = rawRecords.map((r) =>
                convertTableRecordToMarriageRecord(r, metricData.year)
            )
            count = converted.length
            targetStep = 3
            recordLabel = "записей о браке"

            setDocument((prev) => ({
                ...prev,
                title: metricData.documentTitle || prev.title || "Метрическая книга",
                createdAt: metricData.year ? Number(metricData.year) || prev.createdAt : prev.createdAt,
                parish: metricData.parish ? { parish: metricData.parish } : prev.parish,
                marriageRecords: [...(prev.marriageRecords || []), ...converted],
            }))
        } else if (recordType === "deaths") {
            const rawRecords =
                metricData.deathRecords && metricData.deathRecords.length > 0
                    ? metricData.deathRecords
                    : (metricData.records as any[]) || []
            const converted = rawRecords.map((r) =>
                convertTableRecordToDeathRecord(r, metricData.year)
            )
            count = converted.length
            targetStep = 4
            recordLabel = "записей о смерти"

            setDocument((prev) => ({
                ...prev,
                title: metricData.documentTitle || prev.title || "Метрическая книга",
                createdAt: metricData.year ? Number(metricData.year) || prev.createdAt : prev.createdAt,
                parish: metricData.parish ? { parish: metricData.parish } : prev.parish,
                deathRecords: [...(prev.deathRecords || []), ...converted],
            }))
        } else {
            const rawRecords =
                metricData.birthRecords && metricData.birthRecords.length > 0
                    ? metricData.birthRecords
                    : metricData.records || []
            const converted = rawRecords.map((r) =>
                convertTableRecordToBirthRecord(r, metricData.year)
            )
            count = converted.length
            targetStep = 2
            recordLabel = "записей о рождении"

            setDocument((prev) => ({
                ...prev,
                title: metricData.documentTitle || prev.title || "Метрическая книга",
                createdAt: metricData.year ? Number(metricData.year) || prev.createdAt : prev.createdAt,
                parish: metricData.parish ? { parish: metricData.parish } : prev.parish,
                birthRecords: [...(prev.birthRecords || []), ...converted],
            }))
        }

        setInputMode("manual")
        setStep(targetStep)

        toast({
            title: "Данные перенесены в форму",
            description: `Успешно перенесено ${count} ${recordLabel} в форму метрической книги!`,
            variant: "default",
        })
    }

    // Обработчик изменения основных полей документа
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const {name, value} = e.target
        setDocument((prev) => ({...prev, [name]: value}))
    }

    // Обработчик изменения года создания документа
    const handleYearChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value
        const createdAt = Number.parseInt(value, 10)
        if (!isNaN(createdAt) && createdAt > 0 && createdAt <= new Date().getFullYear()) {
            setDocument((prev) => ({...prev, createdAt: value}))
        }
    }

    //Добавление записей
    const addBirthRecord = () => {
        const newRecord: BirthRecord = {
            idDate: Date.now(),
        };
        setDocument((prev) => ({
            ...prev,
            birthRecords: [...prev.birthRecords, newRecord],
        }));
        toast({
            title: "Запись добавлена",
            description: "Новая запись рождения успешно добавлена",
            variant: "default"
        })
    };
    const addMarriageRecord = () => {
        const newRecord: MarriageRecord = {
            idDate: Date.now(),
        };
        setDocument((prev) => ({
            ...prev,
            marriageRecords: [...prev.marriageRecords, newRecord],
        }));
        toast({
            title: "Запись добавлена",
            description: "Новая запись брака успешно добавлена",
            variant: "default"
        })
    };
    const addDeathRecord = () => {
        const newRecord: DeathRecord = {
            idDate: Date.now(),
        };
        setDocument((prev) => ({
            ...prev,
            deathRecords: [...prev.deathRecords, newRecord],
        }));
        toast({
            title: "Запись добавлена",
            description: "Новая запись смерти успешно добавлена",
            variant: "default"
        })
    };

    //Изменение записей
    const handleBirthRecordChange = useCallback((idDate: number, field: string, value: any, key?: keyof FuzzyDate) => {
        setDocument((prev) => ({
            ...prev,
            birthRecords: prev.birthRecords.map((record) =>
                record.idDate === idDate
                    ? {
                        ...record,
                        [field]: key
                            ? {...record[field], [key]: value}
                            : value,
                    }
                    : record
            ),
        }));
    }, []);
    const handleMarriageRecordChange = useCallback((idDate: number, field: string, value: any, key?: keyof FuzzyDate) => {
        setDocument((prev) => ({
            ...prev,
            marriageRecords: prev.marriageRecords.map((record) =>
                record.idDate === idDate
                    ? {
                        ...record,
                        [field]: key
                            ? {...record[field], [key]: value}
                            : value,
                    }
                    : record
            ),
        }));
    }, []);
    const handleDeathRecordChange = useCallback((idDate: number, field: string, value: any, key?: keyof FuzzyDate) => {
        setDocument((prev) => ({
            ...prev,
            deathRecords: prev.deathRecords.map((record) =>
                record.idDate === idDate
                    ? {
                        ...record,
                        [field]: key
                            ? {...record[field], [key]: value}
                            : value,
                    }
                    : record
            ),
        }));
    }, []);

    //Удаление записей
    const removeBirthRecord = useCallback((idDate: number) => {
        setDocument((prev) => ({
            ...prev,
            birthRecords: prev.birthRecords.filter((record) => record.idDate !== idDate),
        }));
    }, []);
    const removeMarriageRecord = useCallback((idDate: number) => {
        setDocument((prev) => ({
            ...prev,
            marriageRecords: prev.marriageRecords.filter((record) => record.idDate !== idDate),
        }));
    }, []);
    const removeDeathRecord = useCallback((idDate: number) => {
        setDocument((prev) => ({
            ...prev,
            deathRecords: prev.deathRecords.filter((record) => record.idDate !== idDate),
        }));
    }, []);

    // Переход к следующему шагу
    const nextStep = () => {

        if (step == 1 && validateDocument()) {
            toast({
                title: "Ошибка валидации",
                description: `${validateDocument()}`,
                variant: "destructive",
            })
            return;
        }

        if (step == 2 && (validateBirthRecords())) {
            toast({
                title: "Ошибка валидации",
                description: `${validateBirthRecords()}`,
                variant: "destructive",
            })
            return;
        }

        if (step == 3 && validateMarriageRecords()) {
            toast({
                title: "Ошибка валидации",
                description: `${validateMarriageRecords()}`,
                variant: "destructive",
            })
            return;
        }

        if (step == 4 && validateDeathRecords()) {
            toast({
                title: "Ошибка валидации",
                description: `${validateDeathRecords()}`,
                variant: "destructive",
            })
            return;
        }

        if (step < steps.length) {
            setDirection(1)
            setStep((prev) => prev + 1)
        }
    }

    // Переход к предыдущему шагу
    const prevStep = () => {
        if (step > 1) {
            setDirection(-1)
            setStep((prev) => prev - 1)
        }
    }

    //Валидация
    const validateDocument = (): string | null => {
        if (!document.title?.trim()) {
            return `Укажите название документа`
        }
        return null;
    };
    const validateBirthRecords = (): string | null => {
        for (const record of document?.birthRecords) {
            if (!record.newbornName?.trim()) {
                return "Укажите имя новорожденного для каждой записи"
            }
        }
        return null;
    };
    const validateMarriageRecords = (): string | null => {
        for (const record of document?.marriageRecords) {
            if (!record.groomFirstName?.trim() || !record.groomLastName?.trim()) {
                return "Укажите имя и фамилию жениха для каждой записи"
            }
            if (!record.brideFirstName?.trim() || !record.brideLastName?.trim()) {
                return "Укажите имя и фамилию невесты для каждой записи"
            }
        }
        return null;
    };
    const validateDeathRecords = (): string | null => {
        for (const record of document?.deathRecords) {
            if (!record.firstName?.trim() || !record.lastName?.trim()) {
                return "Укажите имя и фамилию для каждой записи"
            }
        }
        return null;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await metricDocumentApi.save(document);
            console.log("Документ успешно сохранен");
            toast({
                title: "Документ добавлен",
                description: "Новая запись успешно добавлена в хранилище",
                variant: "success",
            })
            router.push("/documents/new")
        } catch (error) {
            if (error instanceof AxiosError) {
                console.error("Ошибка при сохранении документа:", error.response);
                toast({
                    title: "Ошибка при сохранении документа",
                    description: `${error?.response?.data}`,
                    variant: "destructive",
                })
            } else {
                console.error("Неизвестная ошибка:", error);
                toast({
                    title: "Неизвестная ошибка",
                    variant: "destructive",
                })
            }
        }

    }

    const handleParishChange = useCallback(async (field: keyof MetricDocument, value: string) => {
        setDocument((prev) => ({...prev, parish: {id: undefined, parish: value}}));

        if (value.length > 1) {
            try {
                // Выполняем запрос для получения подсказок по полю "parish"
                const response = await autocompleteApi.getParishes(value);
                setParishes((prev) => ({...prev, [field]: response?.data || []}));
            } catch (error) {
                console.error(`Ошибка загрузки ${field}:`, error);
            }
        } else {
            // Если значение меньше 2 символов, очищаем подсказки
            setParishes((prev) => ({...prev, [field]: []}));
        }

    }, []);
    const renderParishInput = (field: "parish") => {
        const value = document[field]?.parish || "";  // Доступ к полю parish объекта document

        return (
            <div className="relative space-y-2">

                <Label htmlFor={field} className="text-base">
                    Приход
                </Label>
                <div className="relative">
                    <Input
                        placeholder="Например: Успенский приход"
                        value={value}
                        onChange={(e) => handleParishChange(field, e.target.value)} // Обработчик изменения
                        className="pl-10 h-12 text-base"
                    />
                    <Church className="absolute left-3 top-3.5 h-5 w-5 text-muted-foreground"/>
                </div>

                {parishes[field]?.length > 0 && (
                    <ul className="absolute z-10 w-full bg-white border border-gray-300 rounded-md mt-1 max-h-60 overflow-auto">
                        {(parishes[field] as { id: number; parish: string }[]).map((suggestion, index) => {
                            return (
                                <li
                                    key={index}
                                    className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                                    onClick={() => {
                                        setDocument((prev) => {
                                            return {...prev, [field]: suggestion}; // Подставляем выбранное значение (id и parish) в document
                                        });
                                        // Скрываем все подсказки после выбора
                                        setParishes({
                                            ...parishes, // Оставляем остальные подсказки
                                            [field]: [],
                                        });
                                    }}
                                >
                                    {suggestion.parish} {/* Отображаем только поле parish */}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
            <Header/>
            <main className="container mx-auto px-4 py-12">
                <div className={`mx-auto transition-all duration-300 ${inputMode === "ai" || recordsViewMode === "table" ? "max-w-7xl" : "max-w-3xl"}`}>
                    <h1 className="text-4xl font-bold mb-2 bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary/70">
                        Метрическая книга
                    </h1>
                    <p className="text-muted-foreground mb-6">Добавьте информацию о документе и связанных с ним
                        людях</p>

                    {/* Выбор режима ввода */}
                    <div className="flex items-center gap-3 mb-8 bg-muted/40 p-1.5 rounded-xl border max-w-md">
                        <button
                            type="button"
                            onClick={() => setInputMode("manual")}
                            className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-sm font-medium transition-all ${
                                inputMode === "manual"
                                    ? "bg-background text-foreground shadow-sm"
                                    : "text-muted-foreground hover:text-foreground"
                            }`}
                        >
                            <FileText className="h-4 w-4" />
                            Ручной ввод по форме
                        </button>
                        <button
                            type="button"
                            onClick={() => setInputMode("ai")}
                            className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-lg text-sm font-medium transition-all ${
                                inputMode === "ai"
                                    ? "bg-primary text-primary-foreground shadow-sm"
                                    : "text-muted-foreground hover:text-foreground"
                            }`}
                        >
                            <Sparkles className="h-4 w-4" />
                            ИИ-распознавание
                        </button>
                    </div>

                    {inputMode === "ai" ? (
                        <AiDocumentTranscription
                            documentType="metric"
                            documentTitle="Метрическая книга"
                            onSwitchToManual={() => setInputMode("manual")}
                            onTransferMetricData={handleTransferFromAi}
                        />
                    ) : (
                        <>
                            <div className="mb-8">
                        <div className="flex items-center">
                            {steps.map((s, index) => (
                                <React.Fragment key={s.id}>
                                    <div
                                        className={`flex items-center justify-center w-10 h-10 rounded-full ${
                                            step >= s.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                                        } transition-colors duration-300`}
                                    >
                                        {React.createElement(s.icon, {className: "h-5 w-5"})}
                                    </div>
                                    {index < steps.length - 1 && (
                                        <div className="flex-1 h-1 mx-2 bg-muted rounded-full overflow-hidden">
                                            <div
                                                className={`h-full bg-primary rounded-full transition-all duration-500 ease-in-out ${
                                                    step > s.id ? "w-full" : "w-0"
                                                }`}
                                            ></div>
                                        </div>
                                    )}
                                </React.Fragment>
                            ))}
                        </div>
                        <div className="flex justify-between mt-2 text-sm font-medium">
                            {steps.map((s) => (
                                <span key={s.id}
                                      className={step >= s.id ? "text-primary" : "text-muted-foreground"}>
                  {s.title}
                </span>
                            ))}
                        </div>
                    </div>

                    <div className="overflow-hidden rounded-xl shadow-lg">
                        <AnimatePresence initial={false} custom={direction} mode="wait">
                            <motion.div
                                key={step}
                                custom={direction}
                                initial={{x: direction > 0 ? 300 : -300, opacity: 0}}
                                animate={{x: 0, opacity: 1}}
                                exit={{x: direction < 0 ? 300 : -300, opacity: 0}}
                                transition={{
                                    x: {type: "spring", stiffness: 300, damping: 30},
                                    opacity: {duration: 0.2}
                                }}
                            >
                                <Card className="border-none shadow-none">
                                    <CardHeader className="pb-4">
                                        <CardTitle className="text-2xl flex items-center gap-2">
                                            {steps[step - 1].icon &&
                                                React.createElement(steps[step - 1].icon, {className: "h-6 w-6 text-primary"})}
                                            {steps[step - 1].title}
                                        </CardTitle>
                                        <CardDescription>
                                            {step === 1 && "Введите основные данные о добавляемом документе"}
                                            {step === 2 && "Добавьте записи о рождении"}
                                            {step === 3 && "Добавьте записи о браке"}
                                            {step === 4 && "Добавьте записи о смерти"}
                                            {step === 5 && "Проверьте введенные данные перед сохранением"}
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-6">
                                        {step === 1 && (
                                            <>
                                                <div className="space-y-2">
                                                    <Label htmlFor="title" className="text-base">
                                                        Название документа
                                                    </Label>
                                                    <div className="relative">
                                                        <Input
                                                            id="title"
                                                            name="title"
                                                            placeholder="Например: Метрическая книга Вологодской духовной Консистории"
                                                            value={document.title}
                                                            onChange={handleInputChange}
                                                            className="pl-10 h-12 text-base"
                                                        />
                                                        <FileText
                                                            className="absolute left-3 top-3.5 h-5 w-5 text-muted-foreground"/>
                                                    </div>
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="createdAt" className="text-base">
                                                        Год создания
                                                    </Label>
                                                    <div className="relative">
                                                        <Input
                                                            id="createdAt"
                                                            name="createdAt"
                                                            type="number"
                                                            placeholder="Например: 1849"
                                                            value={document.createdAt}
                                                            onChange={handleYearChange}
                                                            min="0"
                                                            max={new Date().getFullYear()}
                                                            className="pl-10 h-12 text-base"
                                                        />
                                                        <Calendar
                                                            className="absolute left-3 top-3.5 h-5 w-5 text-muted-foreground"/>
                                                    </div>
                                                </div>

                                                {renderParishInput("parish")}

                                            </>
                                        )}

                                        {step === 2 && (
                                            <>
                                                {/* Переключатель вида: Карточки / Историческая таблица */}
                                                <div className="flex items-center justify-between mb-3">
                                                    <span className="text-sm font-medium text-muted-foreground">
                                                        Всего записей: {document.birthRecords.length}
                                                    </span>
                                                    <div className="flex items-center gap-1 border rounded-lg p-1 bg-muted/30">
                                                        <button
                                                            type="button"
                                                            onClick={() => setRecordsViewMode("cards")}
                                                            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-all ${
                                                                recordsViewMode === "cards"
                                                                    ? "bg-background shadow-sm text-foreground"
                                                                    : "text-muted-foreground hover:text-foreground"
                                                            }`}
                                                        >
                                                            <LayoutGrid className="h-3.5 w-3.5" />
                                                            Карточки
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setRecordsViewMode("table")}
                                                            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-all ${
                                                                recordsViewMode === "table"
                                                                    ? "bg-background shadow-sm text-foreground"
                                                                    : "text-muted-foreground hover:text-foreground"
                                                            }`}
                                                        >
                                                            <TableIcon className="h-3.5 w-3.5" />
                                                            Таблица разворота
                                                        </button>
                                                    </div>
                                                </div>

                                                {recordsViewMode === "table" ? (
                                                    <div className="mb-4">
                                                        <MetricBookTable
                                                            data={{
                                                                documentTitle: document.title || "Метрическая книга",
                                                                year: document.createdAt,
                                                                part: "Часть первая, о родившихся",
                                                                parish: document.parish?.parish,
                                                                records: document.birthRecords.map((r, idx) => ({
                                                                    id: r.idDate || idx + 1,
                                                                    maleNumber: "",
                                                                    femaleNumber: "",
                                                                    month: r.birthDate?.exactDate?.split(" ")[1] || "",
                                                                    birthDay: r.birthDate?.exactDate?.split(" ")[0] || "",
                                                                    baptismDay: "",
                                                                    name: r.newbornName || "",
                                                                    parents: [
                                                                        r.fatherLastName
                                                                            ? `Отец: ${r.fatherLastName} ${r.fatherFirstName || ""} ${r.fatherMiddleName || ""}`
                                                                            : "",
                                                                        r.motherFirstName
                                                                            ? `Мать: ${r.motherFirstName} ${r.motherMiddleName || ""}`
                                                                            : "",
                                                                    ]
                                                                        .filter(Boolean)
                                                                        .join(", "),
                                                                    godparents: [
                                                                        r.godparentLastName
                                                                            ? `${r.godparentLastName} ${r.godparentFirstName || ""} ${r.godparentMiddleName || ""}`
                                                                            : "",
                                                                    ]
                                                                        .filter(Boolean)
                                                                        .join(""),
                                                                    priest: "",
                                                                    witnesses: "",
                                                                    fatherLastName: r.fatherLastName,
                                                                    fatherFirstName: r.fatherFirstName,
                                                                    fatherMiddleName: r.fatherMiddleName,
                                                                    motherFirstName: r.motherFirstName,
                                                                    motherMiddleName: r.motherMiddleName,
                                                                })),
                                                            }}
                                                            onDataChange={(updated) => {
                                                                // Обновление записей из таблицы
                                                                const newBirthRecords = updated.records.map((r) =>
                                                                    convertTableRecordToBirthRecord(r, document.createdAt)
                                                                )
                                                                setDocument((prev) => ({
                                                                    ...prev,
                                                                    birthRecords: newBirthRecords,
                                                                }))
                                                            }}
                                                        />
                                                    </div>
                                                ) : (
                                                    /* Список карточек записей */
                                                    <ScrollArea className="h-[50vh] pr-4">
                                                        {document.birthRecords.map((record, index) => (
                                                            <BirthRecordForm
                                                                key={record.idDate}
                                                                record={record}
                                                                index={index}
                                                                onRecordChange={handleBirthRecordChange}
                                                                onRemoveRecord={removeBirthRecord}
                                                            />
                                                        ))}
                                                    </ScrollArea>
                                                )}

                                                {/* Кнопки добавления записи */}
                                                <div className="flex gap-4 mt-4">
                                                    <Button onClick={addBirthRecord}
                                                            className="flex-1 h-12 text-base">
                                                        <Plus className="mr-2 h-4 w-4"/> Добавить запись
                                                    </Button>
                                                </div>
                                            </>
                                        )}

                                        {step === 3 && (
                                            <>
                                                {/* Переключатель вида: Карточки / Историческая таблица */}
                                                <div className="flex items-center justify-between mb-3">
                                                    <span className="text-sm font-medium text-muted-foreground">
                                                        Всего записей о браке: {document.marriageRecords.length}
                                                    </span>
                                                    <div className="flex items-center gap-1 border rounded-lg p-1 bg-muted/30">
                                                        <button
                                                            type="button"
                                                            onClick={() => setRecordsViewMode("cards")}
                                                            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-all ${
                                                                recordsViewMode === "cards"
                                                                    ? "bg-background shadow-sm text-foreground"
                                                                    : "text-muted-foreground hover:text-foreground"
                                                            }`}
                                                        >
                                                            <LayoutGrid className="h-3.5 w-3.5" />
                                                            Карточки
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setRecordsViewMode("table")}
                                                            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-all ${
                                                                recordsViewMode === "table"
                                                                    ? "bg-background shadow-sm text-foreground"
                                                                    : "text-muted-foreground hover:text-foreground"
                                                            }`}
                                                        >
                                                            <TableIcon className="h-3.5 w-3.5" />
                                                            Таблица разворота
                                                        </button>
                                                    </div>
                                                </div>

                                                {recordsViewMode === "table" ? (
                                                    <div className="mb-4">
                                                        <MetricBookTable
                                                            data={{
                                                                recordType: "marriages",
                                                                documentTitle: document.title || "Метрическая книга",
                                                                year: document.createdAt,
                                                                part: "Часть вторая, о бракосочетавшихся",
                                                                parish: document.parish?.parish,
                                                                marriageRecords: document.marriageRecords.map((r, idx) => ({
                                                                    id: r.idDate || idx + 1,
                                                                    marriageNumber: String(idx + 1),
                                                                    month: r.marriageDate?.exactDate?.split(" ")[1] || "",
                                                                    marriageDay: r.marriageDate?.exactDate?.split(" ")[0] || "",
                                                                    groomInfo: [r.groomLastName, r.groomFirstName, r.groomMiddleName].filter(Boolean).join(" "),
                                                                    groomLastName: r.groomLastName,
                                                                    groomFirstName: r.groomFirstName,
                                                                    groomMiddleName: r.groomMiddleName,
                                                                    groomAge: r.groomAge ? String(r.groomAge) : "",
                                                                    brideInfo: [r.brideLastName, r.brideFirstName, r.brideMiddleName].filter(Boolean).join(" "),
                                                                    brideLastName: r.brideLastName,
                                                                    brideFirstName: r.brideFirstName,
                                                                    brideMiddleName: r.brideMiddleName,
                                                                    brideAge: r.brideAge ? String(r.brideAge) : "",
                                                                    priest: "",
                                                                    guarantors: r.guarantorRole || "",
                                                                    witnesses: "",
                                                                })),
                                                            }}
                                                            onDataChange={(updated) => {
                                                                const records = updated.marriageRecords || []
                                                                const newMarriageRecords = records.map((r) =>
                                                                    convertTableRecordToMarriageRecord(r, document.createdAt)
                                                                )
                                                                setDocument((prev) => ({
                                                                    ...prev,
                                                                    marriageRecords: newMarriageRecords,
                                                                }))
                                                            }}
                                                        />
                                                    </div>
                                                ) : (
                                                    /* Список записей */
                                                    <ScrollArea className="h-[50vh] pr-4">
                                                        {document.marriageRecords.map((record, index) => (
                                                            <MarriageRecordForm
                                                                key={record.idDate}
                                                                record={record}
                                                                index={index}
                                                                onRecordChange={handleMarriageRecordChange}
                                                                onRemoveRecord={removeMarriageRecord}
                                                            />
                                                        ))}
                                                    </ScrollArea>
                                                )}
                                                {/* Кнопки добавления записи и создания шаблона */}
                                                <div className="flex gap-4 mt-4">
                                                    <Button onClick={addMarriageRecord}
                                                            className="flex-1 h-12 text-base">
                                                        <Plus className="mr-2 h-4 w-4"/> Добавить запись
                                                    </Button>
                                                </div>
                                            </>
                                        )}

                                        {step === 4 && (
                                            <>
                                                {/* Переключатель вида: Карточки / Историческая таблица */}
                                                <div className="flex items-center justify-between mb-3">
                                                    <span className="text-sm font-medium text-muted-foreground">
                                                        Всего записей о смерти: {document.deathRecords.length}
                                                    </span>
                                                    <div className="flex items-center gap-1 border rounded-lg p-1 bg-muted/30">
                                                        <button
                                                            type="button"
                                                            onClick={() => setRecordsViewMode("cards")}
                                                            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-all ${
                                                                recordsViewMode === "cards"
                                                                    ? "bg-background shadow-sm text-foreground"
                                                                    : "text-muted-foreground hover:text-foreground"
                                                            }`}
                                                        >
                                                            <LayoutGrid className="h-3.5 w-3.5" />
                                                            Карточки
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setRecordsViewMode("table")}
                                                            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-all ${
                                                                recordsViewMode === "table"
                                                                    ? "bg-background shadow-sm text-foreground"
                                                                    : "text-muted-foreground hover:text-foreground"
                                                            }`}
                                                        >
                                                            <TableIcon className="h-3.5 w-3.5" />
                                                            Таблица разворота
                                                        </button>
                                                    </div>
                                                </div>

                                                {recordsViewMode === "table" ? (
                                                    <div className="mb-4">
                                                        <MetricBookTable
                                                            data={{
                                                                recordType: "deaths",
                                                                documentTitle: document.title || "Метрическая книга",
                                                                year: document.createdAt,
                                                                part: "Часть третья, о умерших",
                                                                parish: document.parish?.parish,
                                                                deathRecords: document.deathRecords.map((r, idx) => ({
                                                                    id: r.idDate || idx + 1,
                                                                    maleNumber: r.gender === "FEMALE" ? "" : String(idx + 1),
                                                                    femaleNumber: r.gender === "FEMALE" ? String(idx + 1) : "",
                                                                    month: r.deathDate?.exactDate?.split(" ")[1] || "",
                                                                    deathDay: r.deathDate?.exactDate?.split(" ")[0] || "",
                                                                    burialDay: "",
                                                                    deceasedInfo: [r.lastName, r.firstName, r.middleName].filter(Boolean).join(" "),
                                                                    lastName: r.lastName,
                                                                    firstName: r.firstName,
                                                                    middleName: r.middleName,
                                                                    age: r.age ? String(r.age) : "",
                                                                    deathCause: r.deathCause || "",
                                                                    confessorPriest: "",
                                                                    burialPriest: "",
                                                                    burialPlace: r.burialPlace?.place || "",
                                                                    witnesses: "",
                                                                })),
                                                            }}
                                                            onDataChange={(updated) => {
                                                                const records = updated.deathRecords || []
                                                                const newDeathRecords = records.map((r) =>
                                                                    convertTableRecordToDeathRecord(r, document.createdAt)
                                                                )
                                                                setDocument((prev) => ({
                                                                    ...prev,
                                                                    deathRecords: newDeathRecords,
                                                                }))
                                                            }}
                                                        />
                                                    </div>
                                                ) : (
                                                    /* Список записей */
                                                    <ScrollArea className="h-[50vh] pr-4">
                                                        {document.deathRecords.map((record, index) => (
                                                            <DeathRecordForm
                                                                key={record.idDate}
                                                                record={record}
                                                                index={index}
                                                                onRecordChange={handleDeathRecordChange}
                                                                onRemoveRecord={removeDeathRecord}
                                                            />
                                                        ))}
                                                    </ScrollArea>
                                                )}
                                                {/* Кнопки добавления записи и создания шаблона */}
                                                <div className="flex gap-4 mt-4">
                                                    <Button onClick={addDeathRecord}
                                                            className="flex-1 h-12 text-base">
                                                        <Plus className="mr-2 h-4 w-4"/> Добавить запись
                                                    </Button>
                                                </div>
                                            </>
                                        )}

                                        {step === 5 && (
                                            <div className="space-y-6">
                                                <div>
                                                    <h3 className="text-lg font-semibold mb-2">
                                                        Основная информация
                                                    </h3>
                                                    <div className="space-y-1">
                                                        <p>
                                                            <strong>Название:</strong> {document.title}
                                                        </p>
                                                        <p>
                                                            <strong>Год создания:</strong> {document.createdAt}
                                                        </p>
                                                        <p>
                                                            <strong>Приход:</strong> {document.parish?.parish || "Не выбран"}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div>
                                                    <div>
                                                        <h3 className="text-lg font-semibold mb-2">
                                                            Записи о рождении ({document.birthRecords.length})
                                                        </h3>
                                                        <ScrollArea className="h-[20vh] pr-4">
                                                            {document.birthRecords.map((record, index) => (
                                                                <div key={record.idDate}
                                                                     className="mb-4 p-4 border rounded-lg">
                                                                    <h4 className="font-medium">
                                                                        {index + 1}. {record.newbornName || "Без имени"}
                                                                    </h4>
                                                                    <p>
                                                                        Родители: {record.fatherLastName} {record.fatherFirstName} {record.fatherMiddleName} и{" "}
                                                                        {record.motherFirstName} {record.motherMiddleName}
                                                                    </p>
                                                                    <p>
                                                                        Дата рождения:{" "}
                                                                        {record.birthDate ? (
                                                                            record.birthDate.description === "Диапазон" ? (
                                                                                `между ${record.birthDate.startDate} и ${record.birthDate.endDate}`
                                                                            ) : (
                                                                                record.birthDate.description.toLowerCase() + " " + record.birthDate.exactDate
                                                                            )
                                                                        ) : (
                                                                            "Не указана"
                                                                        )}
                                                                    </p>
                                                                </div>
                                                            ))}
                                                        </ScrollArea>
                                                    </div>

                                                    <div>
                                                        <h3 className="text-lg font-semibold mb-2">
                                                            Записи о браке ({document.marriageRecords.length})
                                                        </h3>
                                                        <ScrollArea className="h-[20vh] pr-4">
                                                            {document.marriageRecords.map((record, index) => (
                                                                <div key={record.idDate}
                                                                     className="mb-4 p-4 border rounded-lg">
                                                                    <h4 className="font-medium">
                                                                        {index + 1}.
                                                                        Брак: {record.groomLastName} {record.groomFirstName} и{" "}
                                                                        {record.brideLastName} {record.brideFirstName}
                                                                    </h4>
                                                                    <p>
                                                                        Дата брака:{" "}
                                                                        {record.marriageDate ? (
                                                                            record.marriageDate.description === "Диапазон" ? (
                                                                                `между ${record.marriageDate.startDate} и ${record.marriageDate.endDate}`
                                                                            ) : (
                                                                                record.marriageDate.description.toLowerCase() + " " + record.marriageDate.exactDate
                                                                            )
                                                                        ) : (
                                                                            "Не указана"
                                                                        )}
                                                                    </p>
                                                                </div>
                                                            ))}
                                                        </ScrollArea>
                                                    </div>

                                                    <div>
                                                        <h3 className="text-lg font-semibold mb-2">
                                                            Записи о смерти ({document.deathRecords.length})
                                                        </h3>
                                                        <ScrollArea className="h-[20vh] pr-4">
                                                            {document.deathRecords.map((record, index) => (
                                                                <div key={record.idDate}
                                                                     className="mb-4 p-4 border rounded-lg">
                                                                    <h4 className="font-medium">
                                                                        {index + 1}. {record.lastName} {record.firstName} {record.middleName}
                                                                    </h4>
                                                                    <p>Возраст: {record.age || "Не указан"}</p>
                                                                    <p>
                                                                        Дата смерти:{" "}
                                                                        {record.deathDate ? (
                                                                            record.deathDate.description === "Диапазон" ? (
                                                                                `между ${record.deathDate.startDate} и ${record.deathDate.endDate}`
                                                                            ) : (
                                                                                record.deathDate.description.toLowerCase() + " " + record.deathDate.exactDate
                                                                            )
                                                                        ) : (
                                                                            "Не указана"
                                                                        )}
                                                                    </p>
                                                                    <p>Причина
                                                                        смерти: {record.deathCause || "Не указана"}</p>
                                                                </div>
                                                            ))}
                                                        </ScrollArea>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </CardContent>

                                    <CardFooter className="flex justify-between pt-2">
                                        {step > 1 && (
                                            <Button
                                                variant="outline"
                                                onClick={prevStep}
                                                size="lg"
                                                className="gap-2 text-base group relative overflow-hidden"
                                            >
                                                <ChevronLeft
                                                    className="h-5 w-5 relative z-10 group-hover:-translate-x-1 transition-transform"/>
                                                <span className="relative z-10">Назад</span>
                                                <div
                                                    className="absolute inset-0 bg-primary/5 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
                                            </Button>
                                        )}
                                        {step < steps.length ? (
                                            <Button
                                                onClick={nextStep}
                                                size="lg"
                                                className={`gap-2 text-base group relative overflow-hidden ${step === 1 ? "ml-auto" : ""}`}
                                            >
                                                <span className="relative z-10">Далее</span>
                                                <ChevronRight
                                                    className="h-5 w-5 relative z-10 group-hover:translate-x-1 transition-transform"/>
                                                <div
                                                    className="absolute inset-0 bg-primary-foreground/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
                                            </Button>
                                        ) : (
                                            <Button
                                                onClick={handleSubmit}
                                                size="lg"
                                                className="gap-2 text-base group relative overflow-hidden"
                                            >
                                                <span className="relative z-10">Сохранить</span>
                                                <Save
                                                    className="h-5 w-5 relative z-10 group-hover:scale-110 transition-transform"/>
                                                <div
                                                    className="absolute inset-0 bg-primary-foreground/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
                                            </Button>
                                        )}
                                    </CardFooter>

                                </Card>
                            </motion.div>
                        </AnimatePresence>
                    </div>
                        </>
                    )}
                </div>
            </main>
        </div>
    )
}
