export async function listProject(root: string) {
  const paths: string[] = [];
  const files = new Bun.Glob("**/*.{css,js,jsx,ts,tsx}");

  for await (const file of files.scan({ cwd: root, onlyFiles: true })) {
    const path = file.replaceAll("\\", "/");

    if (!/^(node_modules|dist|coverage)\//.test(path)) {
      paths.push(path);
    }
  }

  return paths;
}
