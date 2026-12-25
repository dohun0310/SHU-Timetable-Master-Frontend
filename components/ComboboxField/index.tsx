"use client";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@dohun0310/components/combobox";
import { Label } from "@dohun0310/components/label";

import type { CatalogFilter } from "@/lib/contracts/course-catalog";
import { labelClass } from "@/lib/field-styles";

interface ComboboxFieldProps {
  id: string;
  name: string;
  label: string;
  options: CatalogFilter[];
  /** 고른 항목의 id. 고르지 않았으면 빈 문자열이다. */
  value: string;
  onValueChange: (value: string) => void;
  /** 입력한 글자가 어느 항목과도 같지 않은지 알린다. 고르지 않고 떠나면 그 글자는 지워진다. */
  onUnmatchedChange: (unmatched: boolean) => void;
  placeholder: string;
}

/**
 * 입력하면서 좁혀 고르는 선택 칸. 화면에는 label을 보여주고 폼에는 id를 싣는다.
 * 카탈로그가 바뀌어 URL의 값이 목록에 없어도 걸려 있는 조건이 보이고 지울 수 있어야 하므로
 * 그 값을 그대로 보여준다.
 */
export default function ComboboxField({
  id,
  name,
  label,
  options,
  value,
  onValueChange,
  onUnmatchedChange,
  placeholder,
}: ComboboxFieldProps) {
  const selected = value
    ? (options.find((option) => option.id === value) ?? {
        id: value,
        label: `${value} (목록에 없음)`,
        count: 0,
      })
    : null;

  const select = (next: string) => {
    onUnmatchedChange(false);
    onValueChange(next);
  };

  /** 이름을 끝까지 입력했으면 목록에서 고르지 않아도 고른 것으로 본다. */
  const handleType = (text: string) => {
    const typed = text.trim().toLowerCase();
    const match = options.find((option) => option.label.toLowerCase() === typed);
    if (match) select(match.id);
    else onUnmatchedChange(typed !== "");
  };

  return (
    <div>
      <Label className={labelClass} htmlFor={id}>
        {label}
      </Label>
      <Combobox
        name={name}
        items={options}
        value={selected}
        onValueChange={(option) => select(option?.id ?? "")}
        onInputValueChange={(text, { reason }) => {
          if (reason === "input-change") handleType(text);
        }}
        itemToStringLabel={(option) => option.label}
        itemToStringValue={(option) => option.id}
        isItemEqualToValue={(option, current) => option.id === current.id}
        autoHighlight
      >
        <ComboboxInput
          id={id}
          placeholder={placeholder}
          showClear={selected !== null}
          className="h-auto bg-background transition-none has-[[data-slot=input-group-control]:focus-visible]:border-gray-500 has-[[data-slot=input-group-control]:focus-visible]:ring-0 [&_[data-slot=input-group-addon]]:py-0 [&_input]:h-auto [&_input]:px-2.5 [&_input]:py-1.5 [&_input]:text-sm [&_input]:placeholder:text-gray-400"
        />
        <ComboboxContent>
          <ComboboxEmpty>검색 결과가 없습니다.</ComboboxEmpty>
          <ComboboxList aria-label={`${label} 목록`}>
            {(option: CatalogFilter) => (
              <ComboboxItem key={option.id} value={option}>
                {option.label} ({option.count})
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  );
}
