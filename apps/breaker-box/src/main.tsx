import { GitBranch, Info, ListChecks, Package, Shuffle, Zap } from 'lucide-react';
import { mountApp } from '@x10/shared/runtime';

import { App } from './App';
import { config } from './app.config';
import './index.css';

const icons: Record<string, React.ReactNode> = {
  '/': <Zap size={18} />,
  '/loads': <ListChecks size={18} />,
  '/rewire': <Shuffle size={18} />,
  '/single-line': <GitBranch size={18} />,
  '/hire-list': <Package size={18} />,
  '/about': <Info size={18} />,
};

const nav = config.nav.map((item) => ({ ...item, icon: icons[item.to] }));

mountApp({ ...config, nav }, <App />);
