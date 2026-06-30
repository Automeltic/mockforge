declare module 'faker' {
  const faker: any;
  export = faker;
}

declare module '@prisma/client' {
  export class PrismaClient {
    constructor(options?: any);
    $connect(): Promise<void>;
    $disconnect(): Promise<void>;
    $executeRawUnsafe(sql: string): Promise<any>;
    [key: string]: any;
  }
}

declare module 'sequelize' {
  const Sequelize: any;
  export = Sequelize;
}
