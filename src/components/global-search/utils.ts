export function extractPreview(content: string): string {
  try {
    let json = JSON.parse(content)
    let texts: string[] = []
    function walk(node: any) {
      if (node.text) texts.push(node.text)
      if (node.content) node.content.forEach(walk)
    }
    walk(json)
    return texts.join(" ").slice(0, 80)
  } catch {
    return content.slice(0, 80)
  }
}
