import type { TreeNode } from './types';

export function buildTree(paths: string[]): TreeNode[] {
  const root: TreeNode = { name: '', path: '', type: 'dir', children: [] };

  for (const path of paths) {
    const segments = path.split('/').filter(Boolean);
    let current = root;
    segments.forEach((segment, index) => {
      const isFile = index === segments.length - 1;
      if (!current.children) current.children = [];
      let child = current.children.find((c) => c.name === segment && c.type === (isFile ? 'file' : 'dir'));
      if (!child) {
        child = {
          name: segment,
          path: segments.slice(0, index + 1).join('/'),
          type: isFile ? 'file' : 'dir',
          ...(isFile ? {} : { children: [] }),
        };
        current.children.push(child);
      }
      current = child;
    });
  }

  const sortNodes = (nodes: TreeNode[]): TreeNode[] => {
    nodes.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
      return a.name.localeCompare(b.name, 'de');
    });
    nodes.forEach((n) => {
      if (n.children) sortNodes(n.children);
    });
    return nodes;
  };

  return sortNodes(root.children ?? []);
}

export function ancestorsOf(path: string): string[] {
  const segments = path.split('/');
  const result: string[] = [];
  for (let i = 1; i < segments.length; i += 1) {
    result.push(segments.slice(0, i).join('/'));
  }
  return result;
}

export function extOf(path: string): string {
  const name = path.split('/').pop() ?? path;
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
}
