import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { GadgetsModule } from './gadgets/gadgets.module';
import { HttpLoggingMiddleware } from './common/middleware/http-logger.middleware';
import { OrdersModule } from './orders/orders.module';
import { SharedModule } from './shared/shared.module';

@Module({
  imports: [SharedModule, GadgetsModule, OrdersModule],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(HttpLoggingMiddleware).forRoutes('*');
  }
}
