import { Controller, Response } from '../corgi/controller';
import { EmptyDeps } from '../corgi/deps';

import { CHANGED } from './events';

interface Args {}

export interface State {
}

export class SelectController extends Controller<Args, EmptyDeps, HTMLSelectElement, State> {

  constructor(response: Response<SelectController>) {
    super(response);
  }

  get value(): string {
    return this.root.value;
  }

  changed(): void {
    this.trigger(CHANGED, {value: this.value});
  }
}

