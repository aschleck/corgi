import { waitMs, waitSettled } from '../common/promises';
import * as corgi from '../corgi';
import { Controller, Response } from '../corgi/controller';
import { EmptyDeps } from '../corgi/deps';

afterEach(() => {
  document.body.innerHTML = '';
});

test('adds element to dom', () => {
  corgi.appendElement(document.body, <span>Hello</span>);
  expect(document.body.innerHTML).toBe('<span>Hello</span>');
});

test('adds function to dom', () => {
  corgi.appendElement(document.body, <Tree />);
  expect(document.body.innerHTML).toBe('<div><span>first</span><div>second</div></div>');
});

test('adds primitive function to dom', () => {
  corgi.appendElement(document.body, <SimpleString />);
  expect(document.body.innerHTML).toBe('hello');
});

test('prefers JSX children over spread children', () => {
  corgi.appendElement(document.body, <ForwardProps />);
  expect(document.body.innerHTML).toBe('<div><span>nested</span></div>');
});

test('keeps spread children when there are no JSX children', () => {
  corgi.appendElement(document.body, <WrapChildren {...{children: [<span>spread</span>]}} />);
  expect(document.body.innerHTML).toBe('<div><span>spread</span></div>');
});

// Like React, a component may return an array. Each element is a sibling, as in a fragment.
test('adds function that returns an array to dom', () => {
  corgi.appendElement(document.body, <div><Siblings /></div>);
  expect(document.body.innerHTML).toBe('<div><span>first</span><div>second</div></div>');
});

test('flattens nested arrays a function returns', () => {
  corgi.appendElement(document.body, <div><NestedSiblings /></div>);
  expect(document.body.innerHTML).toBe('<div><span>one</span>two<div>three</div></div>');
});

test('adds number to dom', () => {
  corgi.appendElement(document.body, 2.718);
  expect(document.body.innerHTML).toBe('2.718');
});

test('adds text to dom', () => {
  corgi.appendElement(document.body, 'hello world');
  expect(document.body.innerHTML).toBe('hello world');
});

test('adds data to dom', () => {
  corgi.appendElement(document.body, <div data={{hello: 1, goAwayNow: 2}}></div>);
  expect(document.body.innerHTML).toBe('<div data-hello=\"1\" data-go-away-now=\"2\"></div>');
});

test('adds wrapper to dom', () => {
  corgi.appendElement(document.body, <WrapChildren><div>hi!</div><span>bye!</span></WrapChildren>);
  expect(document.body.innerHTML).toBe('<div><div>hi!</div><span>bye!</span></div>');
});

test('handles checked boolean attributes', () => {
  corgi.appendElement(document.body, <input type="checkbox" checked={true} />);
  expect(document.body.innerHTML).toBe('<input type=\"checkbox\">');
  expect(document.body.querySelector('input')?.checked).toBe(true);
})

test('skips false boolean attributes', () => {
  corgi.appendElement(document.body, <input type="checkbox" checked={false} />);
  expect(document.body.innerHTML).toBe('<input type=\"checkbox\">');
})

test('adds class attributes', () => {
  corgi.appendElement(document.body, <span className="moo">Hello</span>);
  expect(document.body.innerHTML).toBe('<span class="moo">Hello</span>');
});

test('adds underscore attributes', () => {
  corgi.appendElement(document.body, <text textAnchor="middle" />);
  expect(document.body.innerHTML).toBe('<text text-anchor=\"middle\"></text>');
});

test('sets value on inputs', () => {
  corgi.appendElement(document.body, <input type="text" value="moo" />);
  expect(document.body.innerHTML).toBe('<input type="text">');
  expect((document.body.children[0] as HTMLInputElement).value).toBe('moo');
});

test('sets draggable correctly', () => {
  corgi.appendElement(document.body, <div draggable={true} />);
  expect(document.body.innerHTML).toBe('<div draggable="true"></div>');
  expect((document.body.children[0] as HTMLElement).draggable).toBe(true);
});

test('merges fragments', () => {
  corgi.appendElement(
      document.body,
      <div>
        <>
          <span>Hello</span>
        </>
        <>
          <span>Goodbye</span>
        </>
      </div>);
  expect(document.body.innerHTML).toBe('<div><span>Hello</span><span>Goodbye</span></div>');
});

test('skips fragment', () => {
  corgi.appendElement(document.body, <div><><span>Hello</span></></div>);
  expect(document.body.innerHTML).toBe('<div><span>Hello</span></div>');
});

test('patches dom', async () => {
  corgi.appendElement(document.body, <Flipper />);
  await waitSettled();
  expect(document.body.innerHTML).toBe('<div>Pushed: true</div>');
});

test('patch removes boolean attribute', async () => {
  corgi.appendElement(document.body, <BooleanRemover />);
  await waitSettled();
  expect(document.body.innerHTML).toBe('<input type="checkbox">');
});

// Ensures we can set draggable=false for element types that default to draggable=true.
test('patch keeps draggable false', async () => {
  corgi.appendElement(document.body, <UndraggableFlipper />);
  await waitSettled();
  expect(document.body.innerHTML).toBe('<div draggable="false">Pushed: true</div>');
});

// Browsers ignore the selected attribute on an option once the user has picked it.
test('patch selects an option the user picked before', async () => {
  corgi.appendElement(document.body, <SelectFlipper />);
  await waitSettled();
  const select = document.body.querySelector('select') as HTMLSelectElement;
  // like the user picking them, which select.value doesn't stand in for
  select.options[1].selected = true;
  select.options[0].selected = true;
  flipSelect('b');
  await waitSettled();
  expect(select.value).toBe('b');
});

test('patch modifies fragment after removed child', async () => {
  corgi.appendElement(document.body, <FragmentModifier1 />);
  await waitSettled();
  expect(document.body.innerHTML).toBe('<span>Bye</span>');
});

test('patch handles obsolete state changes', async () => {
  corgi.appendElement(document.body, <FragmentModifier2 />);
  await waitSettled();
  expect(document.body.innerHTML).toBe('<span>Good</span>bye<span>Bye</span>');
});

test('patch adds string attribute', async () => {
  corgi.appendElement(document.body, <StringAdder />);
  await waitSettled();
  expect(document.body.innerHTML).toBe('<span>Good</span>bye');
});

test('patch adds string attribute opposite', async () => {
  corgi.appendElement(document.body, <StringAdder2 />);
  await waitSettled();
  expect(document.body.innerHTML).toBe('Good<span>bye</span><span>friend</span>');
});

test('patch removes string attribute', async () => {
  corgi.appendElement(document.body, <StringRemover />);
  await waitSettled();
  expect(document.body.innerHTML).toBe('<span></span>');
});

test('patch removes class attribute', async () => {
  corgi.appendElement(document.body, <ClassNameRemover />);
  await waitSettled();
  expect(document.body.innerHTML).toBe('<div></div>');
});

test('patches evil counter', async () => {
  corgi.appendElement(document.body, <EvilCounter />);
  await waitSettled();
  expect(document.body.innerHTML).toBe('FirstSecondThird');
});

test('patches evil reducer', async () => {
  corgi.appendElement(document.body, <EvilReducer />);
  await waitSettled();
  expect(document.body.innerHTML).toBe('what');
});

test('patches fragment dom in', async () => {
  corgi.appendElement(document.body, <FragmentFlipper initial={false} />);
  await waitSettled();
  expect(document.body.innerHTML)
      .toBe('<div><span>First</span><div>second</div><span>third</span></div>');
});

test('patches fragment dom out', async () => {
  corgi.appendElement(document.body, <TreeFlipper />);
  await waitSettled();
  expect(document.body.innerHTML)
      .toBe('<div><span>Good</span><div><span>job</span></div><span>you pressed it</span></div>');
});

test('patches a fragment component in and out repeatedly', async () => {
  corgi.appendElement(document.body, <FragmentToggler siblings={false} />);
  await waitSettled();
  expect(document.body.innerHTML).toBe('<div><span>shown</span></div>');
});

test('patches a fragment component in and out between siblings', async () => {
  corgi.appendElement(document.body, <FragmentToggler siblings={true} />);
  await waitSettled();
  expect(document.body.innerHTML)
      .toBe('<div><span>before</span><span>shown</span><span>after</span></div>');
});

test('inserts after dropping a fragment sibling', async () => {
  corgi.appendElement(document.body, <FragmentDropper empty={false} />);
  await waitSettled();
  expect(document.body.innerHTML)
      .toBe('<div><span>b</span><span>new</span><span>tail</span></div>');
  expect(document.body.firstChild?.childNodes.length).toBe(3);
});

test('inserts after dropping an already empty fragment sibling', async () => {
  corgi.appendElement(document.body, <FragmentDropper empty={true} />);
  await waitSettled();
  expect(document.body.innerHTML).toBe('<div><span>new</span><span>tail</span></div>');
  // innerHTML hides empty text nodes. The surviving fragment's placeholder is the only one left.
  expect(document.body.firstChild?.childNodes.length).toBe(3);
});

test('hydrates dom', async () => {
  document.body.innerHTML = '<div>Pushed: false</div>';
  corgi.hydrateElement(document.body, <Flipper />);
  await waitSettled();
  expect(document.body.innerHTML).toBe('<div>Pushed: true</div>');
});

test('hydrates evil', async () => {
  corgi.hydrateElement(document.body, <EvilCounter />);
  await waitSettled();
  expect(document.body.innerHTML).toBe('FirstSecondThird');
});

test('hydrates order correctly', async () => {
  document.body.innerHTML = '<div><span>Goodbye</span></div>';
  corgi.hydrateElement(document.body, <FlipperHidden />);
  await waitSettled();
  expect(document.body.innerHTML).toBe('<div>Hi<span>Goodbye</span></div>');
});

// Function-element state used to leak across siblings whenever one of them
// rendered nested function elements: the inner createVirtualElement consumed
// entries from the parent's lastCreationTrace that belonged to the next
// sibling, so on every re-render of the grandparent, anything past the first
// nesting parent fell back to undefined and reset.
test('nested function-element state survives parent re-render', async () => {
  corgi.appendElement(document.body, <Grandparent />);
  await waitSettled();

  // Leaf is two levels deep (Grandparent -> Middle -> Leaf).
  (document.body.querySelector('[data-leaf]') as HTMLButtonElement).click();
  await waitMs(10);
  expect(document.body.querySelector('[data-leaf]')!.getAttribute('data-leaf')).toBe('open');

  // Sibling is rendered AFTER Middle, so its state lookup is the one that gets
  // corrupted by Leaf consuming the wrong slot.
  (document.body.querySelector('[data-sibling]') as HTMLButtonElement).click();
  await waitMs(10);
  expect(document.body.querySelector('[data-sibling]')!.getAttribute('data-sibling')).toBe('on');

  (document.body.querySelector('[data-bump]') as HTMLButtonElement).click();
  await waitMs(10);
  expect(document.body.querySelector('[data-leaf]')!.getAttribute('data-leaf')).toBe('open');
  expect(document.body.querySelector('[data-sibling]')!.getAttribute('data-sibling')).toBe('on');
});

// A child that updates its own state has to keep it across parent re-renders,
// including ones that leave the child's props untouched. Those take
// patchChildren's cache fast path, which skips the subtree and so never
// re-points the child controller's updateState — leaving it writing through a
// handle the parent has already moved past. It takes a varied re-render then an
// identical one to desync the two, and a final varied one to repaint the child
// from whatever state the parent handed back.
test('child state survives a parent re-render that changes nothing', async () => {
  corgi.appendElement(document.body, <ReRenderParent />);
  await waitSettled();

  const child = () => document.body.querySelector('[data-child]')!;
  const count = () => (child() as HTMLButtonElement).click();
  const vary = () => (document.body.querySelector('[data-vary]') as HTMLButtonElement).click();
  const same = () => (document.body.querySelector('[data-same]') as HTMLButtonElement).click();

  count();
  await waitMs(10);
  expect(child().getAttribute('data-child')).toBe('1');

  vary();
  await waitMs(10);
  same();
  await waitMs(10);

  count();
  await waitMs(10);
  vary();
  await waitMs(10);
  expect(child().getAttribute('data-child')).toBe('2');
});

// Re-renders on both buttons; only `vary` changes what the child is passed.
function ReRenderParent(
    {}: {},
    state: {tick: number; variant: number}|undefined,
    updateState: (s: {tick: number; variant: number}) => void) {
  if (!state) state = {tick: 0, variant: 0};
  const {tick, variant} = state;
  return (
    <div>
      <button
          data-vary
          js={corgi.bind({
            controller: BumpController,
            args: {bump: () => updateState({tick: tick + 1, variant: variant + 1})},
            events: {click: 'clicked'},
            state: [{}, () => {}],
          })}>
        vary
      </button>
      <button
          data-same
          js={corgi.bind({
            controller: BumpController,
            args: {bump: () => updateState({tick: tick + 1, variant})},
            events: {click: 'clicked'},
            state: [{}, () => {}],
          })}>
        same
      </button>
      <CountingChild variant={variant} />
    </div>
  );
}

function CountingChild(
    {}: {variant: number},
    state: {count: number}|undefined,
    updateState: (s: {count: number}) => void) {
  if (!state) state = {count: 0};
  return (
    <button
        data-child={String(state.count)}
        js={corgi.bind({
          controller: CounterController,
          events: {click: 'increment'},
          state: [state, updateState],
        })}>
      child
    </button>
  );
}

// A parent may create an element and then leave it out of what it returns, the
// way a layout builds a panel for a mode it isn't in. That element is in the
// parent's trace but was never mounted. On the next render its lookup must take
// its own slot and find nothing there. It used to skip its unmounted slot and
// claim the next mounted element by the same factory, which dropped every trace
// entry in between, so the stateful children created between the two lost their
// state on every parent render. Fragments made this common, because every
// fragment has the same factory.
test('an element that was created but not mounted does not take a later element\'s slot',
    async () => {
  corgi.appendElement(document.body, <ParentWithUnmountedFragment />);
  await waitSettled();

  const child = () => document.body.querySelector('[data-child]')!;
  const same = () => (document.body.querySelector('[data-same]') as HTMLButtonElement).click();

  (child() as HTMLButtonElement).click();
  await waitMs(10);
  expect(child().getAttribute('data-child')).toBe('1');

  same();
  await waitMs(10);
  expect(child().getAttribute('data-child')).toBe('1');

  (child() as HTMLButtonElement).click();
  await waitMs(10);
  same();
  await waitMs(10);
  expect(child().getAttribute('data-child')).toBe('2');
});

function ParentWithUnmountedFragment(
    {}: {},
    state: {tick: number}|undefined,
    updateState: (s: {tick: number}) => void) {
  if (!state) state = {tick: 0};
  const {tick} = state;
  const unmounted = <><span>never shown</span></>;
  const child = <CountingChild variant={0} />;
  return (
    <div>
      <button
          data-same
          js={corgi.bind({
            controller: BumpController,
            args: {bump: () => updateState({tick: tick + 1})},
            events: {click: 'clicked'},
            state: [{}, () => {}],
          })}>
        same
      </button>
      {tick < 0 ? unmounted : ''}
      {child}
      <><span>{String(tick)}</span></>
    </div>
  );
}

// A parent keeps the children it was handed, and renders them again when its own state changes.
// They were rendered with the state their elements had when the grandparent made them, so applying
// them again would put back whatever a stateful one has changed since.
test('a parent that renders again keeps the state of the children it was handed', async () => {
  corgi.appendElement(
      document.body, <StatefulWrapper><CountingChild variant={0} /></StatefulWrapper>);
  await waitSettled();

  const child = () => document.body.querySelector('[data-child]') as HTMLButtonElement;
  const wrapper = () => document.body.querySelector('[data-wrapper]') as HTMLButtonElement;

  child().click();
  await waitMs(10);
  expect(child().getAttribute('data-child')).toBe('1');

  wrapper().click();
  await waitMs(10);
  expect(wrapper().getAttribute('data-wrapper')).toBe('1');
  expect(child().getAttribute('data-child')).toBe('1');

  child().click();
  await waitMs(10);
  expect(child().getAttribute('data-child')).toBe('2');
});

function StatefulWrapper(
    {children}: {children?: corgi.VElementOrPrimitive[]},
    state: {tick: number}|undefined,
    updateState: (s: {tick: number}) => void) {
  if (!state) state = {tick: 0};
  const {tick} = state;
  return (
    <div>
      <button
          data-wrapper={String(tick)}
          js={corgi.bind({
            controller: BumpController,
            args: {bump: () => updateState({tick: tick + 1})},
            events: {click: 'clicked'},
            state: [{}, () => {}],
          })}>
        wrapper
      </button>
      <div>{children ?? []}</div>
    </div>
  );
}

// When the element occupying a position changes factory (e.g. a router swapping
// between two different views), the new element correctly gets fresh state — but
// its nested function elements must not inherit the *previous* element's child
// state. Both ViewA and ViewB render a Panel at the same position; opening
// ViewA's Panel must not carry over when we swap to ViewB. Regression test for
// the cross-view state leak (a Panel-equivalent table inheriting the filter of
// the view we navigated away from).
test('nested function-element state does not leak when the parent changes type', async () => {
  corgi.appendElement(document.body, <Router />);
  await waitSettled();

  expect(document.body.querySelector('[data-view]')!.getAttribute('data-view')).toBe('a');
  expect(document.body.querySelector('[data-panel]')!.getAttribute('data-panel')).toBe('closed');

  // Open ViewA's panel.
  (document.body.querySelector('[data-panel]') as HTMLButtonElement).click();
  await waitMs(10);
  expect(document.body.querySelector('[data-panel]')!.getAttribute('data-panel')).toBe('open');

  // Swap to ViewB. It's a different component but renders a Panel at the same
  // position; that Panel must start fresh, not inherit ViewA's 'open'.
  (document.body.querySelector('[data-switch]') as HTMLButtonElement).click();
  await waitMs(10);
  expect(document.body.querySelector('[data-view]')!.getAttribute('data-view')).toBe('b');
  expect(document.body.querySelector('[data-panel]')!.getAttribute('data-panel')).toBe('closed');

  // And swapping back to ViewA also starts fresh (state isn't stashed per type).
  (document.body.querySelector('[data-switch]') as HTMLButtonElement).click();
  await waitMs(10);
  expect(document.body.querySelector('[data-view]')!.getAttribute('data-view')).toBe('a');
  expect(document.body.querySelector('[data-panel]')!.getAttribute('data-panel')).toBe('closed');
});

function SimpleString() {
  return 'hello';
}

function Siblings() {
  return [<span key="first">first</span>, <div key="second">second</div>];
}

function NestedSiblings() {
  return [<span key="one">one</span>, ['two', [<div key="three">three</div>]]];
}

// Grandparent has a bump button and two siblings: a wrapper that nests Leaf,
// and Sibling. `tick` is passed as a prop so each parent render produces a
// different factorySource (cache miss in patchChildren), forcing the lookup
// path that previously corrupted sibling state.
function Grandparent(
    {}: {},
    state: {tick: number}|undefined,
    updateState: (s: {tick: number}) => void) {
  if (!state) state = {tick: 0};
  const tick = state.tick;
  return (
    <div>
      <button
          data-bump
          js={corgi.bind({
            controller: BumpController,
            args: {bump: () => updateState({tick: tick + 1})},
            events: {click: 'clicked'},
            state: [{}, () => {}],
          })}>
        bump
      </button>
      <Middle tick={tick} />
      <Sibling tick={tick} />
    </div>
  );
}

function Middle({tick}: {tick: number}) {
  return <div><Leaf tick={tick} /></div>;
}

function Leaf(
    {}: {tick: number},
    state: {open: boolean}|undefined,
    updateState: (s: {open: boolean}) => void) {
  if (!state) state = {open: false};
  return (
    <button
        data-leaf={state.open ? 'open' : 'closed'}
        js={corgi.bind({
          controller: ToggleController,
          events: {click: 'toggle'},
          state: [state, updateState],
        })}>
      leaf
    </button>
  );
}

function Sibling(
    {}: {tick: number},
    state: {on: boolean}|undefined,
    updateState: (s: {on: boolean}) => void) {
  if (!state) state = {on: false};
  return (
    <button
        data-sibling={state.on ? 'on' : 'off'}
        js={corgi.bind({
          controller: SiblingController,
          events: {click: 'toggle'},
          state: [state, updateState],
        })}>
      sibling
    </button>
  );
}

class ToggleController extends Controller<{}, EmptyDeps, HTMLElement, {open: boolean}> {
  toggle(): void { this.updateState({...this.state, open: !this.state.open}); }
}

class CounterController extends Controller<{}, EmptyDeps, HTMLElement, {count: number}> {
  increment(): void { this.updateState({...this.state, count: this.state.count + 1}); }
}

class SiblingController extends Controller<{}, EmptyDeps, HTMLElement, {on: boolean}> {
  toggle(): void { this.updateState({...this.state, on: !this.state.on}); }
}

class BumpController extends Controller<{bump: () => void}, EmptyDeps, HTMLElement, {}> {
  private bumpFn: () => void;
  constructor(response: Response<BumpController>) {
    super(response);
    this.bumpFn = response.args.bump;
  }
  updateArgs(args: {bump: () => void}) {
    this.bumpFn = args.bump;
  }
  clicked(): void { this.bumpFn(); }
}

// Router swaps between two distinct view factories at the same position. Like
// Grandparent, the switch button passes its action via args so each render is a
// fresh factorySource.
function Router(
    {}: {},
    state: {view: 'a'|'b'}|undefined,
    updateState: (s: {view: 'a'|'b'}) => void) {
  if (!state) state = {view: 'a'};
  const view = state.view;
  return (
    <div>
      <button
          data-switch
          js={corgi.bind({
            controller: BumpController,
            args: {bump: () => updateState({view: view === 'a' ? 'b' : 'a'})},
            events: {click: 'clicked'},
            state: [{}, () => {}],
          })}>
        switch
      </button>
      {view === 'a' ? <ViewA /> : <ViewB />}
    </div>
  );
}

function ViewA() {
  return <div data-view="a"><Panel /></div>;
}

function ViewB() {
  return <div data-view="b"><Panel /></div>;
}

function Panel(
    {}: {},
    state: {open: boolean}|undefined,
    updateState: (s: {open: boolean}) => void) {
  if (!state) state = {open: false};
  return (
    <button
        data-panel={state.open ? 'open' : 'closed'}
        js={corgi.bind({
          controller: ToggleController,
          events: {click: 'toggle'},
          state: [state, updateState],
        })}>
      panel
    </button>
  );
}

function WrapChildren({children}: {children?: corgi.VElementOrPrimitive[]}) {
  return <div>{children}</div>;
}

// Spreads the children prop corgi hands it alongside children of its own
function ForwardProps(props: {children?: corgi.VElementOrPrimitive[]}) {
  return <WrapChildren {...props}><span>nested</span></WrapChildren>;
}

function Tree() {
  return (
    <div>
      <span>first</span>
      <div>second</div>
    </div>
  );
}

interface FlipperState {
  pushed: boolean;
}

function UndraggableFlipper(
    {}: {},
    state: FlipperState|undefined,
    updateState: (newState: FlipperState) => void) {
  if (!state) {
    state = {
      pushed: false,
    }
  }

  if (!state.pushed) {
    Promise.resolve().then(() => {
      updateState({pushed: true});
    });
  }

  return <div draggable={false}>Pushed: {String(state.pushed)}</div>;
}

function BooleanRemover(
    {}: {},
    state: FlipperState|undefined,
    updateState: (newState: FlipperState) => void) {
  if (!state) {
    state = {
      pushed: false,
    }
  }

  if (!state.pushed) {
    Promise.resolve().then(() => {
      updateState({pushed: true});
    });
  }

  return <input type="checkbox" checked={state.pushed ? undefined : true} />;
}

let flipSelect: (choice: string) => void = () => {};

function SelectFlipper(
    {}: {},
    state: {choice: string}|undefined,
    updateState: (newState: {choice: string}) => void) {
  if (!state) {
    state = {choice: 'a'};
  }
  flipSelect = choice => {
    updateState({choice});
  };

  return <>
    <select>
      <option value="a" selected={state.choice === 'a' || undefined}>A</option>
      <option value="b" selected={state.choice === 'b' || undefined}>B</option>
    </select>
  </>;
}

function FragmentModifier1(
    {}: {},
    state: FlipperState|undefined,
    updateState: (newState: FlipperState) => void) {
  if (!state) {
    state = {
      pushed: false,
    }
  }

  if (!state.pushed) {
    Promise.resolve().then(() => {
      return updateState({pushed: true});
    });
  }

  if (state.pushed) {
    return <>
      <></>
      <span>Bye</span>
    </>;
  } else {
    return <>
      <><div></div></>
    </>;
  }
}

function FragmentModifier2(
    {}: {},
    state: FlipperState|undefined,
    updateState: (newState: FlipperState) => void) {
  if (!state) {
    state = {
      pushed: false,
    }
  }

  if (!state.pushed) {
    Promise.resolve().then(() => {
      updateState({pushed: true});
    });
  }

  if (state.pushed) {
    return <>
      <>
        <StringAdder />
        <><span>Bye</span></>
      </>
    </>;
  } else {
    return <>
      <>
        <StringAdder />
      </>
    </>;
  }
}

function StringAdder(
    {}: {},
    state: FlipperState|undefined,
    updateState: (newState: FlipperState) => void) {
  if (!state) {
    state = {
      pushed: false,
    }
  }

  if (!state.pushed) {
    Promise.resolve().then(() => {
      updateState({pushed: true});
    });
  }

  if (state.pushed) {
    return <><span>Good</span>bye</>;
  } else {
    return <>Bye</>;
  }
}

function StringAdder2(
    {}: {},
    state: FlipperState|undefined,
    updateState: (newState: FlipperState) => void) {
  if (!state) {
    state = {
      pushed: false,
    }
  }

  if (!state.pushed) {
    Promise.resolve().then(() => {
      updateState({pushed: true});
    });
  }

  if (state.pushed) {
    return <>Good<span>bye</span><span>friend</span></>;
  } else {
    return <>Good</>;
  }
}

function StringRemover(
    {}: {},
    state: FlipperState|undefined,
    updateState: (newState: FlipperState) => void) {
  if (!state) {
    state = {
      pushed: false,
    }
  }

  if (!state.pushed) {
    Promise.resolve().then(() => {
      updateState({pushed: true});
    });
  }

  return <span style={state.pushed ? undefined : 'text-align: middle'}></span>;
}

function ClassNameRemover(
    {}: {},
    state: FlipperState|undefined,
    updateState: (newState: FlipperState) => void) {
  if (!state) {
    state = {
      pushed: false,
    }
  }

  if (!state.pushed) {
    Promise.resolve().then(() => {
      updateState({pushed: true});
    });
  }

  return <div className={state.pushed ? undefined : 'moo'}></div>;
}

function Flipper(
    {}: {},
    state: FlipperState|undefined,
    updateState: (newState: FlipperState) => void) {
  if (!state) {
    state = {
      pushed: false,
    }
  }

  if (!state.pushed) {
    Promise.resolve().then(() => {
      updateState({pushed: true});
    });
  }

  return <div>Pushed: {String(state.pushed)}</div>;
}

function FlipperHidden(
    {}: {},
    state: FlipperState|undefined,
    updateState: (newState: FlipperState) => void) {
  if (!state) {
    state = {
      pushed: false,
    }
  }

  if (!state.pushed) {
    Promise.resolve().then(() => {
      updateState({pushed: true});
    });
  }

  return <div>{state.pushed ? 'Hi' : ''}<span>Goodbye</span></div>;
}

function EvilCounter(
    {}: {},
    state: {count: number}|undefined,
    updateState: (newState: {count: number}) => void) {
  if (!state) {
    state = {
      count: 0,
    }
  }

  if (state.count === 0) {
    Promise.resolve().then(() => {
      updateState({count: 1});
    });
  } else if (state.count === 1) {
    Promise.resolve().then(() => {
      updateState({count: 2});
    });
  } else if (state.count === 2) {
    Promise.resolve().then(() => {
      updateState({count: 3});
    });
  }

  if (state.count === 0) {
    return (
      <>
        <></>
        <></>
        <></>
      </>
    );
  } else if (state.count === 1) {
    return (
      <>
        <></>
        <></>
        <>Third</>
      </>
    );
  } else if (state.count === 2) {
    return (
      <>
        <>First</>
        <></>
        <>Third</>
      </>
    );
  } else if (state.count === 3) {
    return (
      <>
        <>First</>
        <>Second</>
        <>Third</>
      </>
    );
  } else {
    return 'what';
  }
}

function EvilReducer(
    {}: {},
    state: {count: number}|undefined,
    updateState: (newState: {count: number}) => void) {
  if (!state) {
    state = {
      count: 0,
    }
  }

  if (state.count === 0) {
    Promise.resolve().then(() => {
      updateState({count: 1});
    });
  } else if (state.count === 1) {
    Promise.resolve().then(() => {
      updateState({count: 2});
    });
  }

  if (state.count === 0) {
    return (
      <>
        <>A cow</>
        <div>{'Something'}</div>
      </>
    );
  } else if (state.count === 1) {
    return (
      <>
        {'Nothing'}
      </>
    );
  } else {
    return 'what';
  }
}

function FragmentComponent() {
  return <><span>shown</span></>;
}

function Holder({text}: {text: string}) {
  return <><span>{text}</span></>;
}

// Removes one fragment and adds a new sibling in the same render. The new sibling must land
// between the surviving fragment and the tail. Set `empty` to make the removed fragment render
// nothing, which is the harder case: it has no DOM node of its own to remove.
function FragmentDropper(
    {empty}: {empty: boolean},
    state: {count: number}|undefined,
    updateState: (newState: {count: number}) => void) {
  if (!state) {
    state = {
      count: 0,
    }
  }

  const count = state.count;
  if (count < 1) {
    Promise.resolve().then(() => {
      updateState({count: count + 1});
    });
  }

  const first = empty ? <></> : <Holder key="a" text="a" />;
  const second = empty ? <></> : <Holder key="b" text="b" />;
  const kids = count === 0 ? [first, second] : [second];
  const added = count === 1 ? [<span key="new">new</span>] : [];
  return <div><>{kids}</>{added}<span key="tail">tail</span></div>;
}

// Shown on even counts and gone on odd ones, twice over, so that the toggle runs past the first
// removal and back in again.
function FragmentToggler(
    {siblings}: {siblings: boolean},
    state: {count: number}|undefined,
    updateState: (newState: {count: number}) => void) {
  if (!state) {
    state = {
      count: 0,
    }
  }

  const count = state.count;
  if (count < 4) {
    Promise.resolve().then(() => {
      updateState({count: count + 1});
    });
  }

  const toggled = count % 2 === 0 ? <FragmentComponent /> : <></>;
  if (siblings) {
    return <div><span>before</span>{toggled}<span>after</span></div>;
  } else {
    return <div>{toggled}</div>;
  }
}

function FragmentFlipper(
    {initial}: {initial: boolean},
    state: FlipperState|undefined,
    updateState: (newState: FlipperState) => void) {
  if (!state) {
    state = {
      pushed: initial,
    }
  }

  const activeState = state;

  if (state.pushed === initial) {
    Promise.resolve().then(() => {
      updateState({pushed: !activeState.pushed});
    });
  }

  if (state.pushed) {
    return (
      <div>
        <span>First</span>
        <div>second</div>
        <span>third</span>
      </div>
    );
  } else {
    return (
      <div>
        <span>First</span>
        <></>
        <div>third</div>
      </div>
    );
  }
}

function TreeFlipper(
    {}: {},
    state: FlipperState|undefined,
    updateState: (newState: FlipperState) => void) {
  if (!state) {
    state = {
      pushed: false,
    }
  }

  if (!state.pushed) {
    Promise.resolve().then(() => {
      updateState({pushed: true});
    });
  }

  if (state.pushed) {
    return (
      <div>
        <span>Good</span>
        <div><span>job</span></div>
        <span>you pressed it</span>
      </div>
    );
  } else {
    return (
      <div>
        <span>Please</span>
        <div><span>press</span></div>
        <div>the button</div>
      </div>
    );
  }
}

// --- Keyed reconciliation -------------------------------------------------
//
// `key` makes siblings travel by identity across reorders: DOM nodes (and
// any state attached to them) move instead of being rebound at fixed
// positions. Unkeyed siblings still match positionally among themselves.
// Keys land on the function-element wrapper, so `<Keyed key=...>` is what
// the outer patchChildren sees as keyed.

function Keyed({k, label}: {k: string; label: string}) {
  return <span data-k={k}>{label}</span>;
}

// Advances through `orderings` on each click so one test can drive several
// reconcile cases.
function KeyedSwapper(
    {orderings}: {orderings: string[][]},
    state: {step: number}|undefined,
    updateState: (s: {step: number}) => void) {
  if (!state) state = {step: 0};
  const step = state.step;
  return (
    <div
        data-swapper
        js={corgi.bind({
          controller: BumpController,
          args: {bump: () => updateState({step: step + 1})},
          events: {click: 'clicked'},
          state: [{}, () => {}],
        })}>
      {orderings[step].map(k => <Keyed key={k} k={k} label={k} />)}
    </div>
  );
}

test('keys: swapping two keyed siblings reorders DOM', async () => {
  corgi.appendElement(
      document.body,
      <KeyedSwapper orderings={[['a', 'b'], ['b', 'a']]} />);
  await waitSettled();

  expect(document.body.innerHTML)
      .toBe(
          '<div data-swapper="" jscontroller="">'
              + '<span data-k="a">a</span>'
              + '<span data-k="b">b</span>'
              + '</div>');

  (document.body.querySelector('[data-swapper]') as HTMLElement).click();
  await waitMs(10);

  expect(document.body.innerHTML)
      .toBe(
          '<div data-swapper="" jscontroller="">'
              + '<span data-k="b">b</span>'
              + '<span data-k="a">a</span>'
              + '</div>');
});

test('keys: swap reuses the same DOM nodes (move, not recreate)', async () => {
  corgi.appendElement(
      document.body,
      <KeyedSwapper orderings={[['a', 'b'], ['b', 'a']]} />);
  await waitSettled();

  const before = Array.from(
      document.body.querySelectorAll('[data-k]')) as HTMLElement[];
  // Stamp the live nodes; a recreate would drop the stamp.
  before.forEach(el => { el.dataset.tag = `tag-${el.dataset.k}`; });

  (document.body.querySelector('[data-swapper]') as HTMLElement).click();
  await waitMs(10);

  const after = Array.from(
      document.body.querySelectorAll('[data-k]')) as HTMLElement[];
  expect(after[0].dataset.k).toBe('b');
  expect(after[0].dataset.tag).toBe('tag-b');
  expect(after[1].dataset.k).toBe('a');
  expect(after[1].dataset.tag).toBe('tag-a');
});

test('keys: reverse a list of three', async () => {
  corgi.appendElement(
      document.body,
      <KeyedSwapper orderings={[['a', 'b', 'c'], ['c', 'b', 'a']]} />);
  await waitSettled();

  (document.body.querySelector('[data-swapper]') as HTMLElement).click();
  await waitMs(10);

  const ks = Array.from(document.body.querySelectorAll('[data-k]'))
      .map(el => (el as HTMLElement).dataset.k);
  expect(ks).toEqual(['c', 'b', 'a']);
});

test('keys: insert in middle with keys', async () => {
  corgi.appendElement(
      document.body,
      <KeyedSwapper orderings={[['a', 'c'], ['a', 'b', 'c']]} />);
  await waitSettled();

  const beforeC = document.body.querySelector('[data-k="c"]') as HTMLElement;
  beforeC.dataset.tag = 'tag-c';

  (document.body.querySelector('[data-swapper]') as HTMLElement).click();
  await waitMs(10);

  const ks = Array.from(document.body.querySelectorAll('[data-k]'))
      .map(el => (el as HTMLElement).dataset.k);
  expect(ks).toEqual(['a', 'b', 'c']);
  // The pre-existing 'c' should still be the same DOM node.
  const afterC = document.body.querySelector('[data-k="c"]') as HTMLElement;
  expect(afterC.dataset.tag).toBe('tag-c');
});

test('keys: remove from middle with keys', async () => {
  corgi.appendElement(
      document.body,
      <KeyedSwapper orderings={[['a', 'b', 'c'], ['a', 'c']]} />);
  await waitSettled();

  const a = document.body.querySelector('[data-k="a"]') as HTMLElement;
  const c = document.body.querySelector('[data-k="c"]') as HTMLElement;
  a.dataset.tag = 'tag-a';
  c.dataset.tag = 'tag-c';

  (document.body.querySelector('[data-swapper]') as HTMLElement).click();
  await waitMs(10);

  const ks = Array.from(document.body.querySelectorAll('[data-k]'))
      .map(el => (el as HTMLElement).dataset.k);
  expect(ks).toEqual(['a', 'c']);
  // Survivors keep their stamped identity.
  expect((document.body.querySelector('[data-k="a"]') as HTMLElement).dataset.tag)
      .toBe('tag-a');
  expect((document.body.querySelector('[data-k="c"]') as HTMLElement).dataset.tag)
      .toBe('tag-c');
});

// Mixed keyed/unkeyed: keyed travel by key; unkeyed keep their positional
// pairing AMONG UNKEYED SIBLINGS, so reordering keyed siblings doesn't
// disturb unkeyed reuse.
function MixedSwapper(
    {orderings}: {orderings: Array<Array<{kind: 'k', id: string} | {kind: 'u', label: string}>>},
    state: {step: number}|undefined,
    updateState: (s: {step: number}) => void) {
  if (!state) state = {step: 0};
  const step = state.step;
  return (
    <div
        data-swapper
        js={corgi.bind({
          controller: BumpController,
          args: {bump: () => updateState({step: step + 1})},
          events: {click: 'clicked'},
          state: [{}, () => {}],
        })}>
      {orderings[step].map(item =>
          item.kind === 'k'
              ? <Keyed key={item.id} k={item.id} label={item.id} />
              : <span data-u={item.label}>{item.label}</span>
      )}
    </div>
  );
}

test('keys: keyed sibling inserted between unkeyed siblings preserves unkeyed identity', async () => {
  corgi.appendElement(
      document.body,
      <MixedSwapper orderings={[
        [{kind: 'u', label: 'A'}, {kind: 'u', label: 'B'}],
        [{kind: 'u', label: 'A'}, {kind: 'k', id: 'x'}, {kind: 'u', label: 'B'}],
      ]} />);
  await waitSettled();

  const a = document.body.querySelector('[data-u="A"]') as HTMLElement;
  const b = document.body.querySelector('[data-u="B"]') as HTMLElement;
  a.dataset.tag = 'tag-A';
  b.dataset.tag = 'tag-B';

  (document.body.querySelector('[data-swapper]') as HTMLElement).click();
  await waitMs(10);

  // A and B keep their DOM identity; X is freshly created in between.
  expect((document.body.querySelector('[data-u="A"]') as HTMLElement).dataset.tag)
      .toBe('tag-A');
  expect((document.body.querySelector('[data-u="B"]') as HTMLElement).dataset.tag)
      .toBe('tag-B');
  const order = Array.from(document.body.querySelectorAll('span')).map(el => {
    const e = el as HTMLElement;
    return e.dataset.k ?? e.dataset.u;
  });
  expect(order).toEqual(['A', 'x', 'B']);
});

test('keys: reordering keyed siblings doesnt disturb unkeyed positional reuse', async () => {
  corgi.appendElement(
      document.body,
      <MixedSwapper orderings={[
        [{kind: 'k', id: 'x'}, {kind: 'u', label: 'A'}, {kind: 'k', id: 'y'}],
        [{kind: 'k', id: 'y'}, {kind: 'u', label: 'A'}, {kind: 'k', id: 'x'}],
      ]} />);
  await waitSettled();

  const a = document.body.querySelector('[data-u="A"]') as HTMLElement;
  a.dataset.tag = 'tag-A';

  (document.body.querySelector('[data-swapper]') as HTMLElement).click();
  await waitMs(10);

  const order = Array.from(document.body.querySelectorAll('span')).map(el => {
    const e = el as HTMLElement;
    return e.dataset.k ?? e.dataset.u;
  });
  expect(order).toEqual(['y', 'A', 'x']);
  expect((document.body.querySelector('[data-u="A"]') as HTMLElement).dataset.tag)
      .toBe('tag-A');
});

// The bug this all set out to fix: a stateful descendant should travel
// with its keyed ancestor across a reorder. We assert by checking that the
// same DOM node represents 'a' before and after the swap.
class CountController extends Controller<{}, EmptyDeps, HTMLElement, {count: number}> {
  bump(): void { this.updateState({...this.state, count: this.state.count + 1}); }
}

function Counter({k}: {k: string}) {
  return (
    <button
        data-counter={k}
        js={corgi.bind({
          controller: CountController,
          events: {click: 'bump'},
          state: [{count: 0}, () => {}],
        })}>
      counter-{k}
    </button>
  );
}

function CounterRow({k}: {k: string}) {
  return <div data-row={k}><Counter k={k} /></div>;
}

function CounterList(
    {orderings}: {orderings: string[][]},
    state: {step: number}|undefined,
    updateState: (s: {step: number}) => void) {
  if (!state) state = {step: 0};
  const step = state.step;
  return (
    <div
        data-list
        js={corgi.bind({
          controller: BumpController,
          args: {bump: () => updateState({step: step + 1})},
          events: {click: 'clicked'},
          state: [{}, () => {}],
        })}>
      {orderings[step].map(k => <CounterRow key={k} k={k} />)}
    </div>
  );
}

test('keys: stateful descendants travel with their keyed ancestor', async () => {
  corgi.appendElement(
      document.body,
      <CounterList orderings={[['a', 'b'], ['b', 'a']]} />);
  await waitSettled();

  const counterA = document.body.querySelector('[data-counter="a"]') as HTMLElement;
  counterA.click();
  counterA.click();
  counterA.click();
  await waitMs(10);
  expect(document.body.querySelector('[data-counter="a"]')).toBe(counterA);

  // Click the list container (the BumpController), not a counter, to advance.
  (document.body.querySelector('[data-list]') as HTMLElement).click();
  await waitMs(10);

  // Same DOM node — a fresh one would mean we rebound at fixed positions.
  expect(document.body.querySelector('[data-counter="a"]')).toBe(counterA);

  const order = Array.from(document.body.querySelectorAll('[data-counter]'))
      .map(el => (el as HTMLElement).dataset.counter);
  expect(order).toEqual(['b', 'a']);
});

test('keys: duplicate keys among siblings throws on initial mount', () => {
  expect(() => {
    corgi.appendElement(
        document.body,
        <div>
          <span key="dup">first</span>
          <span key="dup">second</span>
        </div>);
  }).toThrow(/Duplicate key 'dup'/);
});

test('keys: duplicate keys in an array a function returns throws', () => {
  expect(() => {
    corgi.appendElement(document.body, <div><DuplicateSiblings /></div>);
  }).toThrow(/Duplicate key 'dup'/);
});

function DuplicateSiblings() {
  return [<span key="dup">first</span>, <span key="dup">second</span>];
}

test('keys: changing the key drops the old element and creates a new one', async () => {
  corgi.appendElement(
      document.body,
      <KeyedSwapper orderings={[['a'], ['b']]} />);
  await waitSettled();

  const before = document.body.querySelector('[data-k="a"]') as HTMLElement;
  before.dataset.tag = 'tag-a';

  (document.body.querySelector('[data-swapper]') as HTMLElement).click();
  await waitMs(10);

  expect(document.body.querySelector('[data-k="a"]')).toBeNull();
  const after = document.body.querySelector('[data-k="b"]') as HTMLElement;
  expect(after).not.toBeNull();
  // Fresh node — should not have inherited 'a's stamp.
  expect(after.dataset.tag).toBeUndefined();
});

test('patches a child factory from an empty fragment to an element', async () => {
  corgi.appendElement(document.body, <AnswerFlipper answers={[undefined, 'found']} />);
  await waitSettled();
  expect(document.body.innerHTML).toBe('<div><div>Done</div><table>found</table></div>');
});

test('patches a child factory from an element to an empty fragment', async () => {
  corgi.appendElement(document.body, <AnswerFlipper answers={['found', undefined]} />);
  await waitSettled();
  expect(document.body.innerHTML).toBe('<div><div>Searching...</div></div>');
});

test('patches a child factory through an empty fragment and back', async () => {
  corgi.appendElement(document.body, <AnswerFlipper answers={['one', undefined, 'two']} />);
  await waitSettled();
  expect(document.body.innerHTML).toBe('<div><div>Done</div><table>two</table></div>');
});

interface AnswerState {
  step: number;
}

// The shape of a search page: a status line, then a child factory that renders nothing until there
// is an answer to show.
function AnswerFlipper(
    {answers}: {answers: Array<string|undefined>},
    state: AnswerState|undefined,
    updateState: (newState: AnswerState) => void) {
  if (!state) {
    state = {step: 0};
  }

  const step = state.step;
  if (step + 1 < answers.length) {
    Promise.resolve().then(() => {
      updateState({step: step + 1});
    });
  }

  const answer = answers[step];
  return (
    <div>
      <div>{answer === undefined ? 'Searching...' : 'Done'}</div>
      <Answer answer={answer} />
    </div>
  );
}

function Answer({answer}: {answer: string|undefined}) {
  if (answer === undefined) {
    return <></>;
  }
  return <table>{answer}</table>;
}

test('patches a trailing child from a string to a component in place', async () => {
  corgi.appendElement(document.body, <StringFlipper shown={[false, true]} />);
  await waitSettled();
  expect(document.body.innerHTML)
      .toBe('<div><span>head</span><span>list</span><div>panel</div></div>');
});

test('patches a trailing child from a component back to a string', async () => {
  corgi.appendElement(document.body, <StringFlipper shown={[true, false, true]} />);
  await waitSettled();
  expect(document.body.innerHTML)
      .toBe('<div><span>head</span><span>list</span><div>panel</div></div>');
});

test('hydrates a trailing empty string and patches it to a component in place', async () => {
  document.body.innerHTML = '<div><span>head</span><span>list</span></div>';
  corgi.hydrateElement(document.body, <StringFlipper shown={[false, true]} />);
  await waitSettled();
  expect(document.body.innerHTML)
      .toBe('<div><span>head</span><span>list</span><div>panel</div></div>');
});

interface StringFlipperState {
  step: number;
}

// The shape of a sidebar: a header and a list, then a panel that is an empty string until something
// is selected.
function StringFlipper(
    {shown}: {shown: boolean[]},
    state: StringFlipperState|undefined,
    updateState: (newState: StringFlipperState) => void) {
  if (!state) {
    state = {step: 0};
  }

  const step = state.step;
  if (step + 1 < shown.length) {
    Promise.resolve().then(() => {
      updateState({step: step + 1});
    });
  }

  return <>
    <div>
      <span>head</span>
      <span>list</span>
      {shown[step] ? <TrailingPanel /> : ''}
    </div>
  </>;
}

function TrailingPanel() {
  return <div>panel</div>;
}

test('hydrates a leading empty fragment before its siblings', async () => {
  document.body.innerHTML = '<div><span>after</span></div>';
  corgi.hydrateElement(document.body, <LeadingEmpty />);
  await waitSettled();
  expect(document.body.firstChild?.childNodes[0]?.nodeType).toBe(Node.TEXT_NODE);
  expect(document.body.innerHTML).toBe('<div><span>after</span></div>');
});

function LeadingEmpty() {
  return <div><></><span>after</span></div>;
}

test('writes fill and stroke on an svg for its shapes to inherit', () => {
  corgi.appendElement(
      document.body,
      <svg fill="none" stroke="red" strokeWidth="2" viewBox="0 0 1 1"><path d="M0 0" /></svg>);
  const svg = document.body.querySelector('svg')!;
  expect(svg.getAttribute('fill')).toBe('none');
  expect(svg.getAttribute('stroke')).toBe('red');
  expect(svg.getAttribute('stroke-width')).toBe('2');
});

test('keeps a sibling\'s state when a component appears and disappears before it', async () => {
  corgi.appendElement(document.body, <PanelBeforeSibling />);
  await waitSettled();
  const sibling = () => document.body.querySelector('[data-sibling]')!;
  const togglePanel = () => (document.body.querySelector('[data-panel]') as HTMLElement).click();

  (sibling() as HTMLButtonElement).click();
  await waitMs(10);
  togglePanel();
  await waitMs(10);
  expect(document.body.innerHTML).toContain('<div>panel</div>');
  expect(sibling().getAttribute('data-sibling')).toBe('on');

  togglePanel();
  await waitMs(10);
  expect(document.body.innerHTML).not.toContain('<div>panel</div>');
  expect(sibling().getAttribute('data-sibling')).toBe('on');
});

// The same, with the component returning its children as an array rather than a fragment or an
// element, so the array is patched as siblings when it grows and shrinks.
test('keeps a sibling\'s state when an array a component returns grows and shrinks', async () => {
  corgi.appendElement(document.body, <div><PanelBeforeSiblingArray /></div>);
  await waitSettled();
  const sibling = () => document.body.querySelector('[data-sibling]')!;
  const togglePanel = () => (document.body.querySelector('[data-panel]') as HTMLElement).click();

  (sibling() as HTMLButtonElement).click();
  await waitMs(10);
  togglePanel();
  await waitMs(10);
  expect(document.body.innerHTML).toContain('<div>panel</div>');
  expect(sibling().getAttribute('data-sibling')).toBe('on');

  togglePanel();
  await waitMs(10);
  expect(document.body.innerHTML).not.toContain('<div>panel</div>');
  expect(sibling().getAttribute('data-sibling')).toBe('on');
});

function PanelBeforeSiblingArray(
    {}: {},
    state: {open: boolean}|undefined,
    updateState: (s: {open: boolean}) => void) {
  if (!state) state = {open: false};
  return [
    <button
        key="toggle"
        data-panel
        js={corgi.bind({
          controller: ToggleController,
          events: {click: 'toggle'},
          state: [state, updateState],
        })}
    />,
    ...(state.open ? [<TrailingPanel key="panel" />] : []),
    <Sibling key="sibling" tick={0} />,
  ];
}

function PanelBeforeSibling(
    {}: {},
    state: {open: boolean}|undefined,
    updateState: (s: {open: boolean}) => void) {
  if (!state) state = {open: false};
  return <div>
    <button
        data-panel
        js={corgi.bind({
          controller: ToggleController,
          events: {click: 'toggle'},
          state: [state, updateState],
        })}
    />
    {state.open ? <TrailingPanel /> : ''}
    <Sibling tick={0} />
  </div>;
}

test('matches state by key when a same-typed sibling disappears before it', async () => {
  corgi.appendElement(document.body, <KeyedSiblings />);
  await waitSettled();
  const siblings = () => [...document.body.querySelectorAll('[data-sibling]')];
  const toggleFirst = () => (document.body.querySelector('[data-panel]') as HTMLElement).click();

  (siblings()[1] as HTMLButtonElement).click();
  await waitMs(10);
  toggleFirst();
  await waitMs(10);
  expect(siblings().map(s => s.getAttribute('data-sibling'))).toEqual(['on']);

  toggleFirst();
  await waitMs(10);
  expect(siblings().map(s => s.getAttribute('data-sibling'))).toEqual(['off', 'on']);
});

function KeyedSiblings(
    {}: {},
    state: {open: boolean}|undefined,
    updateState: (s: {open: boolean}) => void) {
  if (!state) state = {open: true};
  return <div>
    <button
        data-panel
        js={corgi.bind({
          controller: ToggleController,
          events: {click: 'toggle'},
          state: [state, updateState],
        })}
    />
    {state.open ? <Sibling key="a" tick={0} /> : ''}
    <Sibling key="b" tick={0} />
  </div>;
}
