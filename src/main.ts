import cluster from 'node:cluster';
import { existsSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

// no Render as variáveis vêm do painel e não existe .env
if (existsSync('.env')) process.loadEnvFile();

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // FRONT_URL aceita mais de uma origem separada por vírgula (ex.: localhost e Vercel)
  const origens = (process.env.FRONT_URL ?? 'http://localhost:3001').split(',').map((url) => url.trim());
  app.enableCors({ origin: origens });

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const swaggerConfig = new DocumentBuilder()
    .setTitle('API de Adoção de Animais - ONGs')
    .setDescription('ONGs, abrigos, animais, adotantes, processos de adoção, visitas, termos e acompanhamentos.')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const documento = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, documento);

  await app.listen(process.env.PORT ?? 3000);
}

function iniciarCluster() {
  const workers = Number(process.env.CLUSTER_WORKERS) || availableParallelism();
  console.log(`Processo principal ${process.pid} iniciando ${workers} workers`);

  for (let i = 0; i < workers; i++) cluster.fork();

  cluster.on('exit', (worker, codigo) => {
    console.log(`Worker ${worker.process.pid} encerrou (código ${codigo}). Iniciando outro`);
    cluster.fork();
  });
}

if (process.env.CLUSTER === 'true' && cluster.isPrimary) {
  iniciarCluster();
} else {
  bootstrap();
}
