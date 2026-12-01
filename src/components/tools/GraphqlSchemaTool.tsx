import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import CopyButton from "@/components/CopyButton";

type FieldType = "String" | "Int" | "Float" | "Boolean" | "ID" | "DateTime";
interface Field { name: string; type: FieldType; required: boolean; isList: boolean }
interface GqlType { name: string; fields: Field[] }

const fieldTypes: FieldType[] = ["String", "Int", "Float", "Boolean", "ID", "DateTime"];

const GraphqlSchemaTool = () => {
  const [types, setTypes] = useState<GqlType[]>([
    { name: "User", fields: [
      { name: "id", type: "ID", required: true, isList: false },
      { name: "name", type: "String", required: true, isList: false },
      { name: "email", type: "String", required: true, isList: false },
      { name: "age", type: "Int", required: false, isList: false },
    ]},
  ]);

  const updateType = (idx: number, name: string) => setTypes((p) => p.map((t, i) => i === idx ? { ...t, name } : t));
  const addType = () => setTypes((p) => [...p, { name: "NewType", fields: [{ name: "id", type: "ID", required: true, isList: false }] }]);
  const removeType = (idx: number) => setTypes((p) => p.filter((_, i) => i !== idx));

  const updateField = (ti: number, fi: number, updates: Partial<Field>) => {
    setTypes((p) => p.map((t, i) => i === ti ? { ...t, fields: t.fields.map((f, j) => j === fi ? { ...f, ...updates } : f) } : t));
  };
  const addField = (ti: number) => setTypes((p) => p.map((t, i) => i === ti ? { ...t, fields: [...t.fields, { name: "field", type: "String", required: false, isList: false }] } : t));
  const removeField = (ti: number, fi: number) => setTypes((p) => p.map((t, i) => i === ti ? { ...t, fields: t.fields.filter((_, j) => j !== fi) } : t));

  const generate = () => {
    let schema = `scalar DateTime\n\n`;
    for (const t of types) {
      schema += `type ${t.name} {\n`;
      for (const f of t.fields) {
        const typeStr = f.isList ? `[${f.type}]` : f.type;
        schema += `  ${f.name}: ${typeStr}${f.required ? "!" : ""}\n`;
      }
      schema += `}\n\n`;
    }
    // Generate Query type
    schema += `type Query {\n`;
    for (const t of types) {
      const lower = t.name.charAt(0).toLowerCase() + t.name.slice(1);
      schema += `  ${lower}(id: ID!): ${t.name}\n`;
      schema += `  ${lower}s: [${t.name}!]!\n`;
    }
    schema += `}\n`;
    return schema;
  };

  const output = generate();

  return (
    <div className="space-y-4">
      {types.map((t, ti) => (
        <div key={ti} className="rounded-lg border border-border bg-secondary/50 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-muted-foreground">type</span>
            <Input value={t.name} onChange={(e) => updateType(ti, e.target.value)} aria-label="Type name" className="font-mono text-sm bg-secondary border-border w-40" />
            {types.length > 1 && <Button size="icon" variant="ghost" onClick={() => removeType(ti)} aria-label={`Remove ${t.name} type`} className="ml-auto"><Trash2 className="h-4 w-4" /></Button>}
          </div>
          {t.fields.map((f, fi) => (
            <div key={fi} className="grid grid-cols-2 items-center gap-2 sm:flex">
              <Input value={f.name} onChange={(e) => updateField(ti, fi, { name: e.target.value })} aria-label={`Field name for ${t.name}`} className="min-w-0 w-full font-mono text-sm bg-secondary border-border sm:w-32" placeholder="field" />
              <Select value={f.type} onValueChange={(v) => updateField(ti, fi, { type: v as FieldType })}>
                <SelectTrigger aria-label={`Type of ${f.name}`} className="w-full min-w-0 font-mono text-sm bg-secondary border-border sm:w-28"><SelectValue /></SelectTrigger>
                <SelectContent>{fieldTypes.map((ft) => <SelectItem key={ft} value={ft}>{ft}</SelectItem>)}</SelectContent>
              </Select>
              <div className="col-span-2 flex items-center gap-3 sm:contents">
                <label className="touch-target flex items-center justify-center gap-1 text-xs font-mono text-muted-foreground">
                  <input type="checkbox" checked={f.required} onChange={(e) => updateField(ti, fi, { required: e.target.checked })} aria-label={`Mark ${f.name} as required`} />!
                </label>
                <label className="touch-target flex items-center justify-center gap-1 text-xs font-mono text-muted-foreground">
                  <input type="checkbox" checked={f.isList} onChange={(e) => updateField(ti, fi, { isList: e.target.checked })} aria-label={`Mark ${f.name} as a list`} />[]
                </label>
                <Button size="icon" variant="ghost" onClick={() => removeField(ti, fi)} aria-label={`Remove field ${f.name}`} className="ml-auto shrink-0 touch-target sm:ml-0"><Trash2 className="h-3 w-3" /></Button>
              </div>
            </div>
          ))}
          <Button size="sm" variant="outline" onClick={() => addField(ti)}><Plus className="h-3 w-3 mr-1" />Field</Button>
        </div>
      ))}
      <Button variant="outline" onClick={addType}><Plus className="h-4 w-4 mr-1" />Add Type</Button>
      <div className="relative">
        <Textarea value={output} readOnly rows={16} aria-label="GraphQL schema output" className="font-mono text-sm bg-secondary border-border" />
        <CopyButton value={output} label="Copy schema" size="icon" className="absolute right-2 top-2 bg-card" />
      </div>
    </div>
  );
};

export default GraphqlSchemaTool;
