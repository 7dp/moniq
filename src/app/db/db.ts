import { open, Storage } from "@op-engineering/op-sqlite";

export const MAIN_DB_NAME = "mainDb.sqlite";

export const db = open({
  name: MAIN_DB_NAME,
});

export const storage = new Storage({});
