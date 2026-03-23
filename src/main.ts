import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // app.useGlobalPipes(new ValidationPipe());
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,               // DTO에 없는 속성은 제거
    forbidNonWhitelisted: true,    // DTO에 없는 속성이 오면 에러 발생
    transform: true,               // 네트워크 요청 데이터를 DTO 타입으로 자동 변환
  }));

  await app.listen(process.env.PORT ?? 4500);
}
bootstrap();
