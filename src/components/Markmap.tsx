"use client";
import React, { useRef, useEffect } from 'react';
import { Transformer } from 'markmap-lib';
import { Markmap as MarkmapView } from 'markmap-view';

const transformer = new Transformer();

export function Markmap({ markdown }: { markdown: string }) {
  const refSvg = useRef<SVGSVGElement>(null);
  const refMarkmap = useRef<MarkmapView | null>(null);

  useEffect(() => {
    const { root } = transformer.transform(markdown);
    if (refSvg.current) {
      if (!refMarkmap.current) {
        // Initialize
        refMarkmap.current = MarkmapView.create(refSvg.current, {
          color: () => '#141414',
          maxWidth: 300,
          initialExpandLevel: 2,
        }, root);
      } else {
        // Update
        refMarkmap.current.setData(root);
        refMarkmap.current.fit();
      }
    }
  }, [markdown]);

  return <svg className="w-full h-full" ref={refSvg} />;
}
