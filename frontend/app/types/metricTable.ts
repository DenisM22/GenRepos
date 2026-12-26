import { BirthRecord, MarriageRecord, DeathRecord } from "./models"

export type MetricRecordType = "births" | "marriages" | "deaths"

/**
 * 1. Часть первая: О родившихся (Births)
 */
export interface MetricTableRecord {
    id: string | number
    maleNumber: string          // Счет родившихся: мужеска пола
    femaleNumber: string        // Счет родившихся: женска пола
    month: string               // Месяц
    birthDay: string            // День рождения
    birthDayText?: string       // Напр.: "Двадцать четвертаго Марта"
    baptismDay: string          // День крещения
    baptismDayText?: string     // Напр.: "Седьмаго"
    name: string                // Имена родившихся
    parents: string             // Звание, имя, отчество и фамилия родителей, и какого вероисповедания
    godparents: string          // Звание, имя, отчество и фамилия восприемников
    priest: string              // Кто совершал таинство крещения
    witnesses: string           // Рукоприкладство свидетелей записи по желанию

    // Выделенные структурированные поля для связывания с формой BirthRecord
    fatherLastName?: string
    fatherFirstName?: string
    fatherMiddleName?: string
    motherFirstName?: string
    motherMiddleName?: string
    godparentLastName?: string
    godparentFirstName?: string
    godparentMiddleName?: string
    placeName?: string
    volostName?: string
    uyezdName?: string
}

export type MetricBirthRecord = MetricTableRecord

/**
 * 2. Часть вторая: О бракосочетавшихся (Marriages)
 */
export interface MetricMarriageRecord {
    id: string | number
    marriageNumber: string      // Счет браков (№)
    month: string               // Месяц
    marriageDay: string         // День венчания
    marriageDayText?: string    // День прописью

    // Жених
    groomInfo: string           // Звание, имя, отчество, фамилия, вероисповедание жениха и которым браком
    groomLastName?: string
    groomFirstName?: string
    groomMiddleName?: string
    groomAge: string            // Лета жениха
    groomSocialStatus?: string
    groomPlace?: string
    groomMarriageNumber?: string // Которым браком (1, 2 и т.д.)
    groomFatherFirstName?: string
    groomFatherLastName?: string
    groomFatherMiddleName?: string

    // Невеста
    brideInfo: string           // Звание, имя, отчество, фамилия, вероисповедание невесты и которым браком
    brideLastName?: string
    brideFirstName?: string
    brideMiddleName?: string
    brideAge: string            // Лета невесты
    brideSocialStatus?: string
    bridePlace?: string
    brideMarriageNumber?: string // Которым браком (1, 2 и т.д.)
    brideFatherFirstName?: string
    brideFatherLastName?: string
    brideFatherMiddleName?: string

    // Причт и поручители
    priest: string              // Кто совершал таинство
    guarantors: string          // Кто были поручители (по женихе и по невесте)
    groomGuarantors?: string    // Поручители по женихе
    brideGuarantors?: string    // Поручители по невесте
    witnesses: string           // Рукоприкладство свидетелей записи по желанию
}

/**
 * 3. Часть третья: О умерших (Deaths)
 */
export interface MetricDeathRecord {
    id: string | number
    maleNumber: string          // Счет умерших: мужеска пола
    femaleNumber: string        // Счет умерших: женска пола
    month: string               // Месяц
    deathDay: string            // День смерти
    deathDayText?: string       // День смерти прописью
    burialDay: string           // День погребения
    burialDayText?: string      // День погребения прописью

    deceasedInfo: string        // Звание, имя, отчество и фамилия умершего
    lastName?: string
    firstName?: string
    middleName?: string
    gender?: "MALE" | "FEMALE"
    age: string                 // Лета умершего
    maleAge?: string            // Мужеска пола
    femaleAge?: string          // Женска пола
    socialStatus?: string       // Звание/сословие
    place?: string              // Место жительства

    deathCause: string          // От чего умер (причина смерти)
    confessorPriest: string     // Кто исповедовал и приобщал
    burialPriest: string        // Кто совершал погребение
    burialPlace: string         // Где погребены
    witnesses: string           // Рукоприкладство свидетелей записи по желанию
}

/**
 * Унифицированные данные метрической таблицы
 */
export interface MetricTableData {
    recordType: MetricRecordType
    documentTitle?: string
    year?: string | number
    part?: string
    parish?: string
    records: any[]
    birthRecords?: MetricBirthRecord[]
    marriageRecords?: MetricMarriageRecord[]
    deathRecords?: MetricDeathRecord[]
}

// 1. Эталонный образец: Часть первая (О родившихся) - 1905 год (births.png)
export const EXAMPLE_BIRTH_RECORDS: MetricTableData = {
    recordType: "births",
    documentTitle: "Метрической книги на 1905-й годъ, часть первая, о родившихся",
    year: "1905",
    part: "Часть первая, о родившихся",
    parish: "Приходская церковь",
    records: [
        {
            id: 1,
            maleNumber: "113",
            femaleNumber: "",
            month: "Апрель",
            birthDay: "24",
            birthDayText: "Двадцать четвертаго Марта",
            baptismDay: "7",
            baptismDayText: "Седьмаго",
            name: "Борисъ",
            parents: "Крестьянинъ Витебской губерніи, Дрисенскаго уѣзда, Сарейской волости, деревни Кійки Осипъ Ивановъ Кухаренокъ и законная жена его Евдокія Петрова, онъ Римско-Католическаго вѣроисповѣданія, а она православнаго, оба первобрачные.",
            fatherLastName: "Кухаренок",
            fatherFirstName: "Осип",
            fatherMiddleName: "Иванов",
            motherFirstName: "Евдокия",
            motherMiddleName: "Петрова",
            godparents: "Крестьянинъ той же деревни Константинъ Ефимовъ Шабала и крестьянка дѣвица той же волости, деревни Мушина Анна Петрова Унковичъ.",
            godparentLastName: "Шабала",
            godparentFirstName: "Константин",
            godparentMiddleName: "Ефимов",
            priest: "Священникъ Димитрій Любимовъ съ Псаломщикомъ Василіемъ Дубравицкимъ.",
            witnesses: "",
        },
        {
            id: 2,
            maleNumber: "",
            femaleNumber: "84",
            month: "Апрель",
            birthDay: "18",
            birthDayText: "Восьмнадцатаго Марта",
            baptismDay: "7",
            baptismDayText: "Седьмаго",
            name: "Лидія",
            parents: "Могилевской губерніи, Горецкаго уѣзда, Любиничской волости, деревни Кривая крестьянинъ Францъ Феликсовъ Казикевичъ и законная жена его Екатерина Михайлова, онъ Римско-Католическаго вѣроисповѣданія, а она православнаго, оба первобрачные.",
            fatherLastName: "Казикевич",
            fatherFirstName: "Франц",
            fatherMiddleName: "Феликсов",
            motherFirstName: "Екатерина",
            motherMiddleName: "Михайлова",
            godparents: "Крестьянинъ Владимірской губерніи, Переславльскаго уѣзда, Смоленской волости, села Смоленскаго Александръ Васильевъ Плюхинъ и крестьянка дѣвица Ярославской губерніи, Пошехонскаго уѣзда, Шеконской волости, деревни Погорѣлки Анатолія Ѳедорова Москвина.",
            godparentLastName: "Плюхин",
            godparentFirstName: "Александр",
            godparentMiddleName: "Васильев",
            priest: "Священникъ Димитрій Любимовъ съ Псаломщикомъ Василіемъ Дубравицкимъ.",
            witnesses: "",
        },
        {
            id: 3,
            maleNumber: "114",
            femaleNumber: "",
            month: "Апрель",
            birthDay: "23",
            birthDayText: "Двадцать третьяго Марта",
            baptismDay: "7",
            baptismDayText: "Седьмаго",
            name: "Викторъ",
            parents: "Ярославской губерніи, Рыбинскаго уѣзда, Никольской волости, деревни Милюшино крестьянинъ Александръ Михайловъ Комаровъ и законная жена его Екатерина Григорьева, оба православные и первобрачные.",
            fatherLastName: "Комаров",
            fatherFirstName: "Александр",
            fatherMiddleName: "Михайлов",
            motherFirstName: "Екатерина",
            motherMiddleName: "Григорьева",
            godparents: "Крестьянинъ Тверской губерніи, Корчевскаго уѣзда, Горицкой волости, деревни Раменья Сергій Андреевъ Раменскій и крестьянская жена той же губерніи, Бѣжецкаго уѣзда, Сукроменской волости, деревни Сукроменъ Анна Васильева Назарова.",
            godparentLastName: "Раменский",
            godparentFirstName: "Сергий",
            godparentMiddleName: "Андреев",
            priest: "Священникъ Димитрій Любимовъ съ Псаломщикомъ Василіемъ Дубравицкимъ.",
            witnesses: "",
        },
    ],
}

// Алиас для обратной совместимости
export const EXAMPLE_METRIC_RECORDS = EXAMPLE_BIRTH_RECORDS

// 2. Эталонный образец: Часть вторая (О бракосочетавшихся) (marriages.jpg)
export const EXAMPLE_MARRIAGE_RECORDS: MetricTableData = {
    recordType: "marriages",
    documentTitle: "Метрической книги часть вторая, о бракосочетавшихся",
    year: "1905",
    part: "Часть вторая, о бракосочетавшихся",
    parish: "Приходская церковь",
    records: [
        {
            id: 1,
            marriageNumber: "1",
            month: "Январь",
            marriageDay: "16",
            marriageDayText: "Шестнадцатаго",
            groomInfo: "Села Никольскаго крестьянинъ Иванъ Васильевъ Смирновъ, православнаго вѣроисповѣданія, первымъ бракомъ",
            groomLastName: "Смирнов",
            groomFirstName: "Иван",
            groomMiddleName: "Васильев",
            groomAge: "24",
            groomSocialStatus: "крестьянин",
            groomPlace: "село Никольское",
            groomMarriageNumber: "1",
            brideInfo: "Деревни Дубровой крестьянская дѣвица Марія Ѳедорова Иванова, православнаго вѣроисповѣданія, первымъ бракомъ",
            brideLastName: "Иванова",
            brideFirstName: "Мария",
            brideMiddleName: "Федорова",
            brideAge: "20",
            brideSocialStatus: "крестьянская девица",
            bridePlace: "дер. Дуброва",
            brideMarriageNumber: "1",
            priest: "Священникъ Николай Рождественскій съ діакономъ Петромъ и псаломщикомъ",
            guarantors: "По женихѣ: села Никольскаго крестьяне Степанъ Ивановъ и Василій Михайловъ; по невѣстѣ: деревни Дубровой крестьяне Яковъ Ѳедоровъ и Алексѣй Сидоровъ.",
            groomGuarantors: "села Никольскаго крестьяне Степанъ Ивановъ и Василій Михайловъ",
            brideGuarantors: "деревни Дубровой крестьяне Яковъ Ѳедоровъ и Алексѣй Сидоровъ",
            witnesses: "",
        },
        {
            id: 2,
            marriageNumber: "2",
            month: "Январь",
            marriageDay: "23",
            marriageDayText: "Двадцать третьяго",
            groomInfo: "Деревни Сосновки крестьянинъ вдовецъ Петръ Николаевъ Морозовъ, православный, вторымъ бракомъ",
            groomLastName: "Морозов",
            groomFirstName: "Петр",
            groomMiddleName: "Николаев",
            groomAge: "32",
            groomSocialStatus: "крестьянин вдовец",
            groomPlace: "дер. Сосновка",
            groomMarriageNumber: "2",
            brideInfo: "Той же деревни крестьянская вдова Анна Григорьева Павлова, православная, вторымъ бракомъ",
            brideLastName: "Павлова",
            brideFirstName: "Анна",
            brideMiddleName: "Григорьева",
            brideAge: "28",
            brideSocialStatus: "крестьянская вдова",
            bridePlace: "дер. Сосновка",
            brideMarriageNumber: "2",
            priest: "Священникъ Николай Рождественскій съ причтомъ",
            guarantors: "По женихѣ: крестьяне деревни Сосновки Михаилъ Морозовъ и Илья Кузнецовъ; по невѣстѣ: той же деревни крестьяне Григорій Ильинъ и Семенъ Павловъ.",
            groomGuarantors: "деревни Сосновки Михаилъ Морозовъ и Илья Кузнецовъ",
            brideGuarantors: "Григорій Ильинъ и Семенъ Павловъ",
            witnesses: "",
        },
    ],
}

// 3. Эталонный образец: Часть третья (О умерших) (deaths.jpg)
export const EXAMPLE_DEATH_RECORDS: MetricTableData = {
    recordType: "deaths",
    documentTitle: "Метрической книги часть третья, о умершихъ",
    year: "1905",
    part: "Часть третья, о умерших",
    parish: "Приходская церковь",
    records: [
        {
            id: 1,
            maleNumber: "1",
            femaleNumber: "",
            month: "Январь",
            deathDay: "5",
            deathDayText: "Пятаго",
            burialDay: "7",
            burialDayText: "Седьмаго",
            deceasedInfo: "Деревни Березовки крестьянина Павла Семенова Смирнова сынъ Михаилъ",
            lastName: "Смирнов",
            firstName: "Михаил",
            middleName: "Павлов",
            gender: "MALE",
            age: "3 года",
            maleAge: "3 года",
            femaleAge: "",
            socialStatus: "крестьянский сын",
            place: "дер. Березовка",
            deathCause: "Отъ младенческой",
            confessorPriest: "Священникъ Николай Рождественскій",
            burialPriest: "Священникъ Николай Рождественскій съ псаломщикомъ",
            burialPlace: "На приходскомъ кладбищѣ",
            witnesses: "",
        },
        {
            id: 2,
            maleNumber: "",
            femaleNumber: "1",
            month: "Январь",
            deathDay: "12",
            deathDayText: "Двѣнадцатаго",
            burialDay: "14",
            burialDayText: "Четырнадцатаго",
            deceasedInfo: "Села Никольскаго крестьянская вдова Евдокія Никитина Козлова",
            lastName: "Козлова",
            firstName: "Евдокия",
            middleName: "Никитина",
            gender: "FEMALE",
            age: "72 года",
            maleAge: "",
            femaleAge: "72 года",
            socialStatus: "крестьянская вдова",
            place: "село Никольское",
            deathCause: "Отъ старости",
            confessorPriest: "Священникъ Николай Рождественскій",
            burialPriest: "Священникъ Николай Рождественскій съ діакономъ и псаломщикомъ",
            burialPlace: "На приходскомъ кладбищѣ",
            witnesses: "",
        },
        {
            id: 3,
            maleNumber: "2",
            femaleNumber: "",
            month: "Январь",
            deathDay: "20",
            deathDayText: "Двадцатаго",
            burialDay: "22",
            burialDayText: "Двадцать втораго",
            deceasedInfo: "Деревни Липовки крестьянинъ Сергій Андреевъ Бѣловъ",
            lastName: "Белов",
            firstName: "Сергий",
            middleName: "Андреев",
            gender: "MALE",
            age: "48 лѣтъ",
            maleAge: "48",
            femaleAge: "",
            socialStatus: "крестьянин",
            place: "дер. Липовка",
            deathCause: "Отъ чахотки",
            confessorPriest: "Священникъ Николай Рождественскій",
            burialPriest: "Священникъ Николай Рождественскій съ причтомъ",
            burialPlace: "На приходскомъ кладбищѣ",
            witnesses: "",
        },
    ],
}
