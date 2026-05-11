'use client';

import { useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { Select } from '@/components/ui/select';

type Option = {
  id: string;
  name: string;
  project_id?: string;
};

export function FilterBar({
  projects,
  environments,
  deployments,
}: {
  projects: Option[];
  environments: Option[];
  deployments: Option[];
}) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const selectedProject = searchParams.get('projectId');
  const filteredEnvironments = useMemo(
    () => environments.filter((environment) => !selectedProject || environment.project_id === selectedProject),
    [environments, selectedProject],
  );

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <div className="sticky top-3 z-20 mb-8 rounded-[1.9rem] border border-white/10 bg-[linear-gradient(180deg,rgba(8,17,29,0.94),rgba(9,20,33,0.78))] p-4 backdrop-blur-xl">
      <div className="mb-3 flex items-center justify-between gap-4">
        <div>
          <p className="eyebrow">Scope Filters</p>
          <p className="mt-1 text-sm text-muted">Slice metrics by project, environment, deployment, time window, and provider.</p>
        </div>
      </div>
      <div className="grid gap-3 lg:grid-cols-5">
      <Select defaultValue={searchParams.get('projectId') ?? ''} onChange={(event) => updateParam('projectId', event.target.value)}>
        <option value="">All projects</option>
        {projects.map((project, index) => (
          <option key={`${project.id}-${index}`} value={project.id}>
            {project.name}
          </option>
        ))}
      </Select>
      <Select defaultValue={searchParams.get('environmentId') ?? ''} onChange={(event) => updateParam('environmentId', event.target.value)}>
        <option value="">All environments</option>
        {filteredEnvironments.map((environment, index) => (
          <option key={`${environment.id}-${index}`} value={environment.id}>
            {environment.name}
          </option>
        ))}
      </Select>
      <Select defaultValue={searchParams.get('deploymentId') ?? ''} onChange={(event) => updateParam('deploymentId', event.target.value)}>
        <option value="">All deployments</option>
        {deployments.map((deployment, index) => (
          <option key={`${deployment.id}-${index}`} value={deployment.id}>
            {deployment.name}
          </option>
        ))}
      </Select>
      <Select defaultValue={searchParams.get('window') ?? '1h'} onChange={(event) => updateParam('window', event.target.value)}>
        <option value="15m">Last 15m</option>
        <option value="1h">Last 1h</option>
        <option value="6h">Last 6h</option>
        <option value="24h">Last 24h</option>
        <option value="7d">Last 7d</option>
      </Select>
      <Select defaultValue={searchParams.get('provider') ?? ''} onChange={(event) => updateParam('provider', event.target.value)}>
        <option value="">All providers</option>
        <option value="openai">OpenAI</option>
        <option value="anthropic">Anthropic</option>
        <option value="google">Google</option>
        <option value="meta">Meta</option>
      </Select>
      </div>
    </div>
  );
}
