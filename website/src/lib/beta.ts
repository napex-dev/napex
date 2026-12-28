// What is merged but not in a stable release yet, asked of GitHub and npm by the reader's browser: the site is built only when a version is released.
export interface Merged { title: string; number: string }

const json = async (url: string, accept: string) => {
  const answer = await fetch(url, { headers: { accept } });
  if (!answer.ok) throw new Error(`${url} answered ${answer.status}`);
  return answer.json();
};

export async function mergedSince(stableCommit: string): Promise<Merged[]> {
  const commits: { sha: string; commit: { message: string } }[] = await json('https://api.github.com/repos/napex-dev/napex/commits?sha=main&per_page=100', 'application/vnd.github+json');
  const stable = commits.findIndex(({ sha }) => sha === stableCommit);
  return commits.slice(0, stable < 0 ? undefined : stable).flatMap(({ commit }) => {
    const [, title, number] = /^(.+) \(#(\d+)\)$/.exec(commit.message.split('\n')[0]!) ?? [];
    return title && number ? [{ title, number }] : [];
  });
}

export async function betaAfter(stable: string): Promise<string | undefined> {
  const { 'dist-tags': tags } = await json('https://registry.npmjs.org/@napex%2Fcli', 'application/vnd.npm.install-v1+json');
  const beta: string | undefined = tags.beta;
  return beta && beta.split('-')[0]!.localeCompare(stable, 'en', { numeric: true }) > 0 ? beta : undefined;
}
