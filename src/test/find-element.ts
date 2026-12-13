import { isValidElement, type ReactElement, type ReactNode } from "react";

/**
 * Test helper for server components: walks the returned element tree (without rendering) and
 * returns the first element matching the predicate, or null.
 */
export function findElement(
  node: ReactNode,
  match: (element: ReactElement<Record<string, unknown>>) => boolean,
): ReactElement<Record<string, unknown>> | null {
  const queue: ReactNode[] = [node];
  while (queue.length > 0) {
    const current = queue.shift();
    if (Array.isArray(current)) queue.push(...current);
    else if (isValidElement(current)) {
      const element = current as ReactElement<Record<string, unknown>>;
      if (match(element)) return element;
      queue.push(element.props.children as ReactNode);
    }
  }
  return null;
}

/** Concatenated text of every string/number child in the tree. */
export function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement(node)) {
    return textOf((node as ReactElement<{ children?: ReactNode }>).props.children);
  }
  return "";
}
