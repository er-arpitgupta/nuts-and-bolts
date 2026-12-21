import { createContext, useContext } from "react";

/** Ids a `<Field>` hands to the control inside it (label, hint and error wiring). */
interface FieldContextValue {
  id: string;
  labelId: string;
  describedBy: string | undefined;
  invalid: boolean;
  required: boolean;
}

export const FieldContext = createContext<FieldContextValue | null>(null);

export const useFieldContext = () => useContext(FieldContext);

/** Explicit props win over what the surrounding `<Field>` provides. */
export function useFieldProps(props: {
  id?: string;
  required?: boolean;
  "aria-describedby"?: string;
  "aria-invalid"?: unknown;
}) {
  const field = useFieldContext();
  return {
    id: props.id ?? field?.id,
    required: props.required ?? field?.required,
    "aria-describedby": props["aria-describedby"] ?? field?.describedBy,
    "aria-invalid": (props["aria-invalid"] as boolean | undefined) ?? (field?.invalid || undefined),
  };
}
