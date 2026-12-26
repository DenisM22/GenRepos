package backend.services;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.util.MimeTypeUtils;
import reactor.core.publisher.Flux;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Iterator;

@Service
@RequiredArgsConstructor
@Slf4j
public class AiTranscriptionService {

    private final ChatClient chatClient;

    public String transcribe(byte[] originalImageBytes, String documentType) {
        log.info("Received image for transcription, type={}, raw size={} KB",
                documentType, originalImageBytes.length / 1024);

        long compressStart = System.currentTimeMillis();
        byte[] compressedJpeg;
        try {
            compressedJpeg = compressToJpeg(new ByteArrayInputStream(originalImageBytes), 0.85f);
        } catch (Exception e) {
            log.warn("Image compression failed ({}), using original bytes", e.getMessage());
            compressedJpeg = originalImageBytes;
        }

        long compressDuration = System.currentTimeMillis() - compressStart;
        log.info("Compressed to JPEG: {} KB in {} ms (reduced by ~{}%)",
                compressedJpeg.length / 1024,
                compressDuration,
                originalImageBytes.length > 0 ? (100 - (compressedJpeg.length * 100 / originalImageBytes.length)) : 0);

        Resource imageResource = new ByteArrayResource(compressedJpeg) {
            @Override
            public String getFilename() {
                return "document.jpg";
            }
        };

        String promptText = resolvePrompt(documentType);

        log.info("Sending document image to Vertex AI Gemini...");
        long requestStart = System.currentTimeMillis();

        String response = chatClient.prompt()
                .user(u -> u
                        .text(promptText)
                        .media(MimeTypeUtils.IMAGE_JPEG, imageResource)
                )
                .call()
                .content();

        long totalDuration = System.currentTimeMillis() - requestStart;
        log.info("Transcription completed in {} ms ({} seconds)", totalDuration, totalDuration / 1000);

        return response;
    }

    public Flux<String> streamTranscribe(byte[] originalImageBytes, String documentType) {
        log.info("Received image for streaming transcription, type={}, raw size={} KB",
                documentType, originalImageBytes.length / 1024);

        long compressStart = System.currentTimeMillis();
        byte[] compressedJpeg;
        try {
            compressedJpeg = compressToJpeg(new ByteArrayInputStream(originalImageBytes), 0.85f);
        } catch (Exception e) {
            log.warn("Image compression failed ({}), using original bytes", e.getMessage());
            compressedJpeg = originalImageBytes;
        }

        long compressDuration = System.currentTimeMillis() - compressStart;
        log.info("Compressed to JPEG: {} KB in {} ms (reduced by ~{}%)",
                compressedJpeg.length / 1024,
                compressDuration,
                originalImageBytes.length > 0 ? (100 - (compressedJpeg.length * 100 / originalImageBytes.length)) : 0);

        Resource imageResource = new ByteArrayResource(compressedJpeg) {
            @Override
            public String getFilename() {
                return "document.jpg";
            }
        };

        String promptText = resolvePrompt(documentType);

        log.info("Streaming document image to Vertex AI Gemini...");

        return chatClient.prompt()
                .user(u -> u
                        .text(promptText)
                        .media(MimeTypeUtils.IMAGE_JPEG, imageResource)
                )
                .stream()
                .content();
    }

    private String resolvePrompt(String documentType) {
        if (documentType == null) {
            documentType = "metric";
        }

        return switch (documentType.toLowerCase().trim()) {
            case "confessional" -> """
                    Перед тобой страница исповедной ведомости (росписи) Российской империи с рукописным текстом (синодальная форма 1737/1799 гг.).
                    
                    Графы формуляра:
                    1. № дворов/домов
                    2. Число людей: Мужеска пола / Женска пола
                    3. Духовные и их домашние / дворяне / крестьяне: чин или сословие, степень родства, имена, отчества, фамилии
                    4. Лѣта отъ рожденія: Мужеска пола / Женска пола
                    5. Были у исповеди и Святого Причастия
                    6. Которые же исповедались токмо, а не причастились / Которые не исповедались (с указанием причины)
                    
                    Твоя задача:
                    1. Сначала дай краткое текстовое описание документа (заголовок, приход церкви, село/деревня, год).
                    2. Обязательно сформируй структурированный JSON блок в формате ```json ... ```:
                    ```json
                    {
                      "documentTitle": "Исповедная ведомость ... года",
                      "year": "1850",
                      "parish": "Церковь ...",
                      "settlement": "село / деревня ...",
                      "records": [
                        {
                          "householdNumber": "1",
                          "maleNumber": "1",
                          "femaleNumber": "",
                          "personInfo": "Иван Петров Смирнов",
                          "firstName": "Иван",
                          "lastName": "Смирнов",
                          "middleName": "Петров",
                          "gender": "MALE",
                          "familyStatus": "глава семьи",
                          "socialStatus": "крестьяне",
                          "maleAge": "45",
                          "femaleAge": "",
                          "confessedAndCommuned": "был",
                          "confessedOnly": "",
                          "notConfessed": ""
                        }
                      ]
                    }
                    ```
                    Поля в records:
                    - householdNumber: номер двора / дома
                    - maleNumber: порядковый номер мужчины
                    - femaleNumber: порядковый номер женщины
                    - personInfo: полный оригинальный текст строки (сословие, родство, ФИО)
                    - firstName, lastName, middleName: структурированное ФИО
                    - gender: "MALE" или "FEMALE"
                    - familyStatus: глава семьи, жена, сын, дочь, брат, сноха, племянник и т.д.
                    - socialStatus: священнослужители, помещичьи крестьяне, мещане и т.д.
                    - maleAge: возраст мужчин
                    - femaleAge: возраст женщин
                    - confessedAndCommuned: "был" / отметка в графе "Были у исповеди и причастия"
                    - confessedOnly: если только исповедался
                    - notConfessed: причина, если не был у исповеди (за малолетством, по отлучке и др.)
                    """;
            case "revision" -> """
                    Перед тобой страница ревизской сказки (подушной переписи населения) Российской империи (форма Ревизской сказки).
                    
                    Графы формуляра:
                    1. Семьи: По последней ревизии состояло № / По сей ревизии состоит №
                    2. Мужеский пол / Женский пол: Имя, отчество, фамилия, сыновья, степень родства, сословие
                    3. По последней ревизии состояло (лет)
                    4. Из того числа выбыло: когда именно и по какому случаю (умер в каком году, отдан в рекруты, переведен)
                    5. Ныне налицо (лет)
                    
                    Твоя задача:
                    1. Сначала дай краткое текстовое описание документа (номер ревизии, год, губерния, уезд, волость, населенный пункт, помещик/владелец).
                    2. Обязательно сформируй структурированный JSON блок в формате ```json ... ```:
                    ```json
                    {
                      "documentTitle": "Ревизская сказка 1858 года (X ревизия)",
                      "revisionNumber": "10",
                      "year": "1858",
                      "province": "Вологодская губерния",
                      "uyezd": "Вологодский уезд",
                      "volost": "Богородская волость",
                      "place": "деревня Березовка",
                      "landowner": "Помещик ...",
                      "records": [
                        {
                          "currentHousehold": "1",
                          "previousHousehold": "1",
                          "personInfo": "Иван Петров Смирнов",
                          "firstName": "Иван",
                          "lastName": "Смирнов",
                          "middleName": "Петров",
                          "gender": "MALE",
                          "familyStatus": "глава семьи",
                          "socialStatus": "помещичьи крестьяне",
                          "previousAge": "45",
                          "departureInfo": "",
                          "departureYear": "",
                          "departureReason": "",
                          "currentAge": "52"
                        }
                      ]
                    }
                    ```
                    Поля в records:
                    - currentHousehold: номер семьи по сей (текущей) ревизии
                    - previousHousehold: номер семьи по прошлой ревизии
                    - personInfo: полный оригинальный текст строки (имя, родство, пояснения)
                    - firstName, lastName, middleName: структурированное ФИО
                    - gender: "MALE" или "FEMALE"
                    - familyStatus: глава семьи, сын, брат, жена, дочь, сноха, внук
                    - socialStatus: сословие (помещичьи крестьяне, дворовые люди, государственные крестьяне)
                    - previousAge: возраст по прошлой ревизии (лет)
                    - departureInfo: текст выбытия (например: "Умер в 1854 году", "В 1855 г. отдан в рекруты")
                    - departureYear: год выбытия (если есть)
                    - departureReason: причина (умер, рекрут, переведен, бежал)
                    - currentAge: возраст ныне налицо (лет)
                    """;
            default -> """
                    Перед тобой разворот или страница метрической книги Российской империи с рукописным дореволюционным текстом.
                    В метрической книге существует три основных вида записей (части):
                    1. "Часть первая: О родившихся" (births)
                    2. "Часть вторая: О бракосочетавшихся" (marriages)
                    3. "Часть третья: О умерших" (deaths)
                    
                    Твоя задача:
                    1. Внимательно определи по заголовку страниц, шапке и графам, какая именно часть перед тобой:
                       - "births" (О родившихся) — графы: счет родившихся (муж./жен.), месяц и день рождения/крещения, имена родившихся, родители, восприемники (крестные), кто совершал крещение.
                       - "marriages" (О бракосочетавшихся) — графы: счет браков, месяц и день венчания, звание, имя, отчество, фамилия, вероисповедание жениха и невесты, лета жениха и невесты (и которым браком), кто совершал таинство, поручители (по жениху и невесте).
                       - "deaths" (О умерших) — графы: счет умерших (муж./жен.), месяц и день смерти/погребения, звание, имя, отчество, фамилия умершего, лета умершего (муж./жен.), от чего умер (причина смерти), кто исповедовал и приобщал, кто совершал погребение и где погребены.
                    
                    2. Сначала дай краткое текстовое описание документа (заголовок книги, часть, год, приход/церковь).
                    
                    3. Обязательно сформируй структурированный JSON блок в формате ```json ... ```:
                    ```json
                    {
                      "recordType": "births | marriages | deaths",
                      "documentTitle": "Метрическая книга на 1905 год, Часть ...",
                      "year": "1905",
                      "part": "Часть первая, о родившихся / Часть вторая, о бракосочетавшихся / Часть третья, о умерших",
                      "parish": "Название прихода или церкви (если указано)",
                      "records": [ ... ]
                    }
                    ```
                    
                    Формат записей в массиве "records" в зависимости от recordType:
                    
                    Для "births":
                    {
                      "maleNumber": "113",
                      "femaleNumber": "",
                      "month": "Апрель",
                      "birthDay": "24",
                      "birthDayText": "Двадцать четвертого Марта",
                      "baptismDay": "7",
                      "baptismDayText": "Седьмого",
                      "name": "Борис",
                      "parents": "Крестьянин Витебской губернии, Дрисенского уезда, Сарейской волости, деревни Кийки Осип Иванов Кухаренок и законная жена его Евдокия Петрова, он Римско-Католического вероисповедания, а она православного, оба первобрачные.",
                      "fatherLastName": "Кухаренок",
                      "fatherFirstName": "Осип",
                      "fatherMiddleName": "Иванов",
                      "motherFirstName": "Евдокия",
                      "motherMiddleName": "Петрова",
                      "fatherSocialStatus": "крестьянин",
                      "place": "дер. Кийки",
                      "godparents": "Крестьянин той же деревни Константин Ефимов Шабала и крестьянка девица той же волости, деревни Мушина Анна Петрова Ункович.",
                      "godparentLastName": "Шабала",
                      "godparentFirstName": "Константин",
                      "godparentMiddleName": "Ефимов",
                      "priest": "Священник Димитрий Любимов с Псаломщиком Василием Дубравицким",
                      "witnesses": ""
                    }
                    
                    Для "marriages":
                    {
                      "marriageNumber": "1",
                      "month": "Январь",
                      "marriageDay": "15",
                      "marriageDayText": "Пятнадцатого",
                      "groomInfo": "Села Никольского крестьянин Иван Васильев Смирнов, православного вероисповедания, первым браком",
                      "groomLastName": "Смирнов",
                      "groomFirstName": "Иван",
                      "groomMiddleName": "Васильев",
                      "groomAge": "23",
                      "groomSocialStatus": "крестьянин",
                      "groomPlace": "село Никольское",
                      "groomMarriageNumber": "1",
                      "brideInfo": "Деревни Дубровой крестьянская девица Мария Федорова Иванова, православная, первым браком",
                      "brideLastName": "Иванова",
                      "brideFirstName": "Мария",
                      "brideMiddleName": "Федорова",
                      "brideAge": "19",
                      "brideSocialStatus": "крестьянка девица",
                      "bridePlace": "дер. Дуброва",
                      "brideMarriageNumber": "1",
                      "priest": "Священник Иоанн Попов с диаконом Петром Воскресенским",
                      "guarantors": "По женихе: села Никольского крестьяне Степан Иванов и Петр Михайлов; по невесте: деревни Дубровой крестьяне Яков Федоров и Василий Сидоров",
                      "groomGuarantors": "села Никольского крестьяне Степан Иванов и Петр Михайлов",
                      "brideGuarantors": "деревни Дубровой крестьяне Яков Федоров и Василий Сидоров",
                      "witnesses": ""
                    }
                    
                    Для "deaths":
                    {
                      "maleNumber": "4",
                      "femaleNumber": "",
                      "month": "Февраль",
                      "deathDay": "10",
                      "deathDayText": "Десятого",
                      "burialDay": "12",
                      "burialDayText": "Двенадцатого",
                      "deceasedInfo": "Деревни Березовки крестьянина Павла Семенова Смирнова сын Михаил",
                      "lastName": "Смирнов",
                      "firstName": "Михаил",
                      "middleName": "Павлов",
                      "gender": "MALE",
                      "age": "3 года",
                      "maleAge": "3",
                      "femaleAge": "",
                      "socialStatus": "крестьянский сын",
                      "place": "дер. Березовка",
                      "deathCause": "от младенческой",
                      "confessorPriest": "Священник Николай Рождественский",
                      "burialPriest": "Священник Николай Рождественский с псаломщиком",
                      "burialPlace": "на приходском кладбище",
                      "witnesses": ""
                    }
                    
                    Сохраняй имена людей, географические названия и важные детали точно. Если поле отсутствует или графа пуста — пиши пустую строку "".
                    """;
        };
    }

    private byte[] compressToJpeg(InputStream sourceStream, float quality) throws IOException {
        BufferedImage original = ImageIO.read(sourceStream);
        if (original == null) {
            throw new IllegalArgumentException("Unsupported image format");
        }

        BufferedImage rgbImage = new BufferedImage(
                original.getWidth(),
                original.getHeight(),
                BufferedImage.TYPE_INT_RGB
        );
        Graphics2D g = rgbImage.createGraphics();
        g.drawImage(original, 0, 0, Color.WHITE, null);
        g.dispose();

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        Iterator<ImageWriter> writers = ImageIO.getImageWritersByFormatName("jpg");
        if (!writers.hasNext()) {
            throw new IllegalStateException("No JPEG ImageWriter found");
        }
        ImageWriter writer = writers.next();
        try (ImageOutputStream ios = ImageIO.createImageOutputStream(baos)) {
            writer.setOutput(ios);
            ImageWriteParam param = writer.getDefaultWriteParam();
            param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            param.setCompressionQuality(quality);
            writer.write(null, new IIOImage(rgbImage, null, null), param);
        } finally {
            writer.dispose();
        }

        return baos.toByteArray();
    }
}
