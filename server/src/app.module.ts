import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ResumeModule } from './resume/resume.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (config: ConfigService) => {
        if (config.get('USE_MEMORY_DB') === 'true') {
          const { MongoMemoryServer } = await import('mongodb-memory-server');
          const mongod = await MongoMemoryServer.create();
          const uri = mongod.getUri();
          console.log('Using in-memory MongoDB (dev mode)');
          return { uri };
        }
        return { uri: config.get('MONGODB_URI') || 'mongodb://localhost:27017/resume-analyzer' };
      },
      inject: [ConfigService],
    }),
    ResumeModule,
  ],
})
export class AppModule {}
