import { booking } from "@/content/diagrams";
import { Diagram } from "./Diagram";

/** Where a guest's money and a stay's nights go, in the diagram language. */
export function MoneyFlow() {
  return <Diagram spec={booking} />;
}
