import { ZodError } from "zod";

export type ActionResult<T = undefined> = {
  data?: T;
  fieldErrors?: Record<string, string[] | undefined>;
  message: string;
  ok: boolean;
};

export const emptyActionState: ActionResult = {
  message: "",
  ok: false,
};

export function fromZodError<T = undefined>(error: ZodError): ActionResult<T> {
  const flattened = error.flatten();

  return {
    fieldErrors: flattened.fieldErrors,
    message: "Please review the highlighted fields and try again.",
    ok: false,
  };
}
