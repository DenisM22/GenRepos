package backend.config;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.AsyncSupportConfigurer;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class AiConfig implements WebMvcConfigurer {

    @Bean
    public ChatClient chatClient(ChatModel chatModel) {
        return ChatClient.create(chatModel);
    }

    @Override
    public void configureAsyncSupport(AsyncSupportConfigurer configurer) {
        // Устанавливаем таймаут асинхронного стриминга в 5 минут (300 000 мс)
        configurer.setDefaultTimeout(300_000);
    }
}
