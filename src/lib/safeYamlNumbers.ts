import { visit, type Document } from "yaml";
import { assertSafeNumericLiteral, UNSAFE_NUMBER_MESSAGE } from "./safeJson.ts";

/** Call on a document parsed with intAsBigInt: true, while scalar sources are
 * still present. Convert only safe integers to Number for subsequent JSON. */
export function normalizeYamlNumbers(document: Document): void {
  visit(document, {
    Scalar(_, scalar) {
      if (typeof scalar.value === "bigint") {
        const number = Number(scalar.value);
        if (!Number.isSafeInteger(number)) throw new RangeError(UNSAFE_NUMBER_MESSAGE);
        scalar.value = number;
      } else if (typeof scalar.value === "number") {
        assertSafeNumericLiteral(scalar.source ?? String(scalar.value), scalar.value);
      }
    },
  });
}
