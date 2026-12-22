import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateSessions1760000002000 implements MigrationInterface {
    name = 'CreateSessions1760000002000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "auth_sessions" ("id" uuid NOT NULL, "user_id" integer NOT NULL, "refresh_hash" text NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, CONSTRAINT "uq_auth_sessions_refresh_hash" UNIQUE ("refresh_hash"), CONSTRAINT "REL_50ccaa6440288a06f0ba693ccc" UNIQUE ("user_id"), CONSTRAINT "PK_641507381f32580e8479efc36cd" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "products" ALTER COLUMN "created_date" SET DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "auth_sessions" ADD CONSTRAINT "fk_auth_sessions_user" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "auth_sessions" DROP CONSTRAINT "fk_auth_sessions_user"`);
        await queryRunner.query(`ALTER TABLE "products" ALTER COLUMN "created_date" SET DEFAULT CURRENT_TIMESTAMP`);
        await queryRunner.query(`DROP TABLE "auth_sessions"`);
    }

}
