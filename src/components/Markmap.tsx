"use client";

import React, { useRef, useEffect } from "react";
import { useTheme } from "next-themes";
import { Transformer } from "markmap-lib";
import { Markmap as MarkmapView } from "markmap-view";

const transformer = new Transformer();

export function Markmap({ markdown }: { markdown: string }) {
  const refSvg = useRef<SVGSVGElement>(null);
  const refMarkmap = useRef<MarkmapView | null>(null);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const { root } = transformer.transform(markdown);
    const strokeColor = resolvedTheme === "dark" ? "#f4f4f5" : "#141414";

    if (refSvg.current) {
      if (!refMarkmap.current) {
        refMarkmap.current = MarkmapView.create(
          refSvg.current,
          {
            color: () => strokeColor,
            maxWidth: 300,
            initialExpandLevel: 2,
          },
          root,
        );
      } else {
        refMarkmap.current.setOptions({
          color: () => strokeColor,
          maxWidth: 300,
          initialExpandLevel: 2,
        });
        refMarkmap.current.setData(root);
        refMarkmap.current.fit();
      }
    }
  }, [markdown, resolvedTheme]);

  return (
    <svg
      className="w-full h-full [&_text]:fill-current text-on-surface"
      ref={refSvg}
    />
  );
}
