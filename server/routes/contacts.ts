import { Router } from "express";
import { postContact, putContact, putReachedOut, removeContact } from "../controllers/contacts.ts";

// Mounted at /api/contacts in app.ts.
export const contactsRouter = Router();

contactsRouter.post("/", postContact);
contactsRouter.put("/:id", putContact);
contactsRouter.put("/:id/reached-out", putReachedOut);
contactsRouter.delete("/:id", removeContact);
