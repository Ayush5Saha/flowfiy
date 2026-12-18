import { BookOpen, FileSpreadsheet, Mail, MessageCircle, Table2, UsersRound } from "lucide-react";
import { TRUST } from "./content";

const tools = [Mail, MessageCircle, Table2, FileSpreadsheet, BookOpen, UsersRound];

export function TrustStrip() {
  return (
    <section id="trust" className="rc-tools" aria-label="Compatible tools">
      <div className="rc-wrap">
        <p className="rc-mono">{TRUST.toolsLabel}</p>
        <ul>
          {TRUST.tools.map((tool, i) => {
            const Icon = tools[i];
            return (
              <li key={tool}>
                <Icon aria-hidden="true" size={21} strokeWidth={1.65} />
                {tool}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
