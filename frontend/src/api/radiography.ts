// The check of what only Radiografía uses. It goes apart from the common one, so
// that an error here does not leave "Dónde estamos" without its data.
import {
  isListOf,
  isObject,
  isText,
  orNull,
  type Check,
  type Situation,
} from "./indicator";

const isGrade: Check = (data) =>
  Number.isInteger(data) && Number(data) >= 1 && Number(data) <= 6;

export function hasGrades(data: Situation): boolean {
  const grades: unknown = data.grades;
  const quarters: readonly { readonly indicators: unknown }[] = data.quarters;
  if (
    !isListOf(
      grades,
      (item) => isObject(item) && isGrade(item.grade) && isText(item.text),
    )
  ) {
    return false;
  }
  const texts = new Map(data.grades.map(({ grade, text }) => [grade, text]));
  return (
    data.grades.length === 6 &&
    texts.size === 6 &&
    // The text of today is that of the legend, or there is no data.
    data.today.indicators.every(({ grade, grade_text: text }) =>
      grade === null
        ? text === null
        : isGrade(grade) && texts.get(grade) === text,
    ) &&
    quarters.every(
      ({ indicators }) =>
        isListOf(
          indicators,
          (item) => isObject(item) && orNull(isGrade)(item.grade),
        ) &&
        // The same ones, in the same order: each row takes its place.
        indicators.length === data.indicators.length &&
        indicators.every(
          (item, index) =>
            isObject(item) && item.id === data.indicators[index]?.id,
        ),
    )
  );
}
