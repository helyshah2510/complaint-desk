import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateHistoryAndComments1797921098837 implements MigrationInterface {
    name = 'CreateHistoryAndComments1797921098837'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "comments" ("id" SERIAL NOT NULL, "ticketId" integer NOT NULL, "authorId" integer NOT NULL, "message" text NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_8bf68bc960f2b69e818bdb90dcb" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "ticket_history" ("id" SERIAL NOT NULL, "ticketId" integer NOT NULL, "changedById" integer, "action" character varying NOT NULL, "oldValue" text, "newValue" text, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_6d0f4bc32cc3581d6a016bca30a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "comments" ADD CONSTRAINT "FK_469fc1a5c6798a3b7a6de4dfc6e" FOREIGN KEY ("ticketId") REFERENCES "tickets"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "comments" ADD CONSTRAINT "FK_4548cc4a409b8651ec75f70e280" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "ticket_history" ADD CONSTRAINT "FK_2bde375c7f9f2ffd77381df611b" FOREIGN KEY ("ticketId") REFERENCES "tickets"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "ticket_history" ADD CONSTRAINT "FK_392d4316da8dc2e1bb3b72cc850" FOREIGN KEY ("changedById") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "ticket_history" DROP CONSTRAINT "FK_392d4316da8dc2e1bb3b72cc850"`);
        await queryRunner.query(`ALTER TABLE "ticket_history" DROP CONSTRAINT "FK_2bde375c7f9f2ffd77381df611b"`);
        await queryRunner.query(`ALTER TABLE "comments" DROP CONSTRAINT "FK_4548cc4a409b8651ec75f70e280"`);
        await queryRunner.query(`ALTER TABLE "comments" DROP CONSTRAINT "FK_469fc1a5c6798a3b7a6de4dfc6e"`);
        await queryRunner.query(`DROP TABLE "ticket_history"`);
        await queryRunner.query(`DROP TABLE "comments"`);
    }

}
