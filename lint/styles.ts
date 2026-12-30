import postcss from "postcss";

export interface Declaration {
  file: string;
  name: string;
  value: string;
}

export async function readStyles(root: string, paths: string[]) {
  return Promise.all(
    paths
      .filter((path) => path.endsWith(".css"))
      .map(async (file) => ({
        file,
        sheet: postcss.parse(await Bun.file(`${root}/${file}`).text(), { from: file }),
      })),
  );
}

export function declarationsOf({ file, sheet }: { file: string; sheet: postcss.Root }) {
  const declarations: Declaration[] = [];
  sheet.walkDecls(({ prop, value }) => {
    declarations.push({ file, name: prop, value });
  });

  return declarations;
}

export function tokensIn(value: string) {
  return [...value.matchAll(/var\(\s*(--[\w-]+)/g)].map(([, name = ""]) => name);
}
