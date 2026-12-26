import { PersonFromRevisionDocument } from "./models"

export interface RevisionTableRecord {
    id: string | number
    currentHousehold: string     // Номер семьи по сей ревизии
    previousHousehold: string    // Номер семьи по последней ревизии
    personInfo: string           // Мужеский/женский пол (имя, отчество, фамилия, родство к главе)
    firstName: string            // Имя
    lastName: string             // Фамилия
    middleName: string           // Отчество
    gender: "MALE" | "FEMALE"   // Пол
    familyStatus: string         // Родство: глава семьи, сын, брат, жена, дочь, сноха
    socialStatus: string         // Сословие: помещичьи крестьяне, дворовые люди, государственные крестьяне
    previousAge: string          // По последней ревизии состояло (лет)
    departureInfo: string        // Из того числа выбыло: когда именно и по какому случаю (умер, рекрут и т.д.)
    departureYear: string        // Год выбытия
    departureReason: string      // Причина выбытия (умер, отдан в рекруты, переведен)
    currentAge: string           // Ныне налицо (лет)
    femaleCurrentAge?: string    // Возраст женщин (лет)
    notes?: string               // Особые отметки
}

export interface RevisionTableData {
    documentTitle: string
    revisionNumber: string       // Например: 10 или X ревизия
    year: string | number        // Например: 1858
    province?: string            // Губерния
    uyezd?: string               // Уезд
    volost?: string              // Волость
    place?: string               // Село/деревня
    landowner?: string           // Помещик / ведомство
    records: RevisionTableRecord[]
}

/**
 * Эталонный образец ревизской сказки (соответствует историческому формуляру revision.jpg)
 */
export const EXAMPLE_REVISION_RECORDS: RevisionTableData = {
    documentTitle: "Ревизская сказка 1858 года (X ревизия)",
    revisionNumber: "10",
    year: 1858,
    province: "Вологодская губерния",
    uyezd: "Вологодский уезд",
    volost: "Богородская волость",
    place: "деревня Березовка",
    landowner: "Надворный советник Петр Николаев Сабуров",
    records: [
        {
            id: 1,
            currentHousehold: "1",
            previousHousehold: "1",
            personInfo: "Иван Петров Смирнов",
            firstName: "Иван",
            lastName: "Смирнов",
            middleName: "Петров",
            gender: "MALE",
            familyStatus: "глава семьи",
            socialStatus: "помещичьи крестьяне",
            previousAge: "45",
            departureInfo: "",
            departureYear: "",
            departureReason: "",
            currentAge: "52",
        },
        {
            id: 2,
            currentHousehold: "1",
            previousHousehold: "1",
            personInfo: "Ивана Петрова сын Василий",
            firstName: "Василий",
            lastName: "Смирнов",
            middleName: "Иванов",
            gender: "MALE",
            familyStatus: "сын",
            socialStatus: "помещичьи крестьяне",
            previousAge: "18",
            departureInfo: "В 1854 году отдан в рекруты",
            departureYear: "1854",
            departureReason: "отдан в рекруты",
            currentAge: "",
        },
        {
            id: 3,
            currentHousehold: "1",
            previousHousehold: "1",
            personInfo: "Ивана Петрова второй сын Михаил",
            firstName: "Михаил",
            lastName: "Смирнов",
            middleName: "Иванов",
            gender: "MALE",
            familyStatus: "сын",
            socialStatus: "помещичьи крестьяне",
            previousAge: "12",
            departureInfo: "",
            departureYear: "",
            departureReason: "",
            currentAge: "19",
        },
        {
            id: 4,
            currentHousehold: "1",
            previousHousehold: "1",
            personInfo: "Ивана Петрова брат Алексей Петров",
            firstName: "Алексей",
            lastName: "Смирнов",
            middleName: "Петров",
            gender: "MALE",
            familyStatus: "брат",
            socialStatus: "помещичьи крестьяне",
            previousAge: "38",
            departureInfo: "Умер в 1853 году",
            departureYear: "1853",
            departureReason: "умер",
            currentAge: "",
        },
        {
            id: 5,
            currentHousehold: "1",
            previousHousehold: "1",
            personInfo: "Ивана Петрова жена Марья Федорова",
            firstName: "Марья",
            lastName: "Смирнова",
            middleName: "Федорова",
            gender: "FEMALE",
            familyStatus: "жена",
            socialStatus: "помещичьи крестьяне",
            previousAge: "",
            departureInfo: "",
            departureYear: "",
            departureReason: "",
            currentAge: "50",
            femaleCurrentAge: "50",
        },
        {
            id: 6,
            currentHousehold: "1",
            previousHousehold: "1",
            personInfo: "Его же дочь Анна",
            firstName: "Анна",
            lastName: "Смирнова",
            middleName: "Иванова",
            gender: "FEMALE",
            familyStatus: "дочь",
            socialStatus: "помещичьи крестьяне",
            previousAge: "",
            departureInfo: "",
            departureYear: "",
            departureReason: "",
            currentAge: "16",
            femaleCurrentAge: "16",
        },
        {
            id: 7,
            currentHousehold: "2",
            previousHousehold: "2",
            personInfo: "Федор Григорьев Кузнецов",
            firstName: "Федор",
            lastName: "Кузнецов",
            middleName: "Григорьев",
            gender: "MALE",
            familyStatus: "глава семьи",
            socialStatus: "помещичьи крестьяне",
            previousAge: "32",
            departureInfo: "",
            departureYear: "",
            departureReason: "",
            currentAge: "39",
        },
        {
            id: 8,
            currentHousehold: "2",
            previousHousehold: "2",
            personInfo: "Федора Григорьева сын Николай",
            firstName: "Николай",
            lastName: "Кузнецов",
            middleName: "Федоров",
            gender: "MALE",
            familyStatus: "сын",
            socialStatus: "помещичьи крестьяне",
            previousAge: "4",
            departureInfo: "",
            departureYear: "",
            departureReason: "",
            currentAge: "11",
        },
        {
            id: 9,
            currentHousehold: "2",
            previousHousehold: "2",
            personInfo: "Федора Григорьева жена Аксинья Степанова",
            firstName: "Аксинья",
            lastName: "Кузнецова",
            middleName: "Степанова",
            gender: "FEMALE",
            familyStatus: "жена",
            socialStatus: "помещичьи крестьяне",
            previousAge: "",
            departureInfo: "",
            departureYear: "",
            departureReason: "",
            currentAge: "36",
            femaleCurrentAge: "36",
        },
    ],
}
