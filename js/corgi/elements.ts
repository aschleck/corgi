import { AnyBoundController, UnboundEvents } from './binder';
import { Rendered } from './vdom';

declare global {
  namespace JSX {
    // What may be a tag: an intrinsic element, or a function component. Declaring it makes tsc check
    // what a component returns. Each parameter is `never` so that a component of any props and state
    // fits.
    type ElementType =
        keyof IntrinsicElements|
        ((props: never, state: never, updateState: never) => Rendered);
    // JSX-level attribute so `key` is allowed on function components too,
    // not just intrinsic elements. Consumed by the vdom; see Properties.key.
    interface IntrinsicAttributes {
      key?: string;
    }
    interface IntrinsicElements {
      a: AnchorProperties;
      article: Properties;
      aside: Properties;
      button: ButtonProperties;
      canvas: Properties;
      code: Properties;
      circle: CircleProperties;
      clipPath: Properties;
      dd: Properties;
      defs: Properties;
      details: Properties;
      div: Properties;
      dl: Properties;
      dt: Properties;
      form: Properties;
      footer: Properties;
      g: GroupProperties;
      h1: Properties;
      h2: Properties;
      h3: Properties;
      h4: Properties;
      h5: Properties;
      h6: Properties;
      hr: Properties;
      header: Properties;
      i: Properties;
      img: ImageProperties;
      input: InputProperties;
      label: Properties;
      li: Properties;
      line: LineProperties;
      main: Properties;
      nav: Properties;
      option: OptionProperties;
      p: Properties;
      path: PathProperties;
      pattern: PatternProperties;
      polygon: PolygonProperties;
      polyline: PolylineProperties;
      pre: Properties;
      rect: RectProperties;
      section: Properties;
      select: SelectProperties;
      span: Properties;
      summary: Properties;
      svg: SVGProperties;
      table: Properties;
      tbody: Properties;
      td: TdProperties;
      text: TextProperties;
      textarea: TextAreaProperties;
      th: Properties;
      thead: Properties;
      time: Properties;
      title: Properties;
      tr: Properties;
      ul: Properties;
    }
  }
}

export interface Properties {
  ariaLabel?: string;
  autofocus?: boolean;
  children?: unknown[],
  className?: string;
  data?: {[key: string]: boolean|number|string};
  draggable?: boolean;
  id?: string;
  js?: AnyBoundController;
  // Opts into keyed reconciliation: keyed children travel by key across
  // reorders instead of being rebound at fixed positions. Unkeyed siblings
  // still match positionally among themselves. Never written to the DOM.
  key?: string;
  role?: string;
  style?: string; // TODO(april): this is sad
  tabindex?: string;
  title?: string;
  translate?: 'no'|'yes';
  unboundEvents?: UnboundEvents;
}

interface SVGFilledProperties {
  fill?: string;
  fillOpacity?: number|string;
}

interface SVGStrokedProperties {
  stroke?: string;
  strokeDasharray?: string;
  strokeLinecap?: 'butt'|'round'|'square';
  strokeLinejoin?: 'arcs'|'bevel'|'miter'|'miter-clip'|'round';
  strokeMiterlimit?: number|string;
  strokeOpacity?: number|string;
  strokeWidth?: number|string;
}

export interface AnchorProperties extends Properties {
  href?: string;
  rel?: string;
  target?: '_self'|'_blank'|'_parent'|'_top';
}

export interface ButtonProperties extends Properties {
  disabled?: boolean;
  type?: 'submit';
}

export interface ImageProperties extends Properties {
  alt?: string;
  height?: string;
  src?: string;
  width?: string;
}

export interface BaseInputProperties extends Properties {
  disabled?: boolean;
  name?: string;
  placeholder?: string;
  size?: number;
  value?: string;
}

export interface InputCheckboxProperties extends BaseInputProperties {
  checked?: boolean;
  indeterminate?: boolean;
  type: 'checkbox';
}

export interface InputFileProperties extends BaseInputProperties {
  accept?: string;
  capture?: string;
  multiple?: boolean;
  type: 'file';
  // Lets the user pick a directory, every file under which is selected. Despite the prefix it is
  // supported by every major browser.
  webkitdirectory?: boolean;
}

export interface InputNumberProperties extends BaseInputProperties {
  max?: string;
  min?: string;
  step?: string;
  type: 'number';
}

export interface InputOtherProperties extends BaseInputProperties {
  type?:
      'color'
      |'date'
      |'datetime-local'
      |'email'
      |'month'
      |'password'
      |'search'
      |'tel'
      |'text'
      |'time'
      |'url'
      |'week';
}

export interface InputRadioProperties extends BaseInputProperties {
  checked?: boolean;
  type: 'radio';
}

export interface InputRangeProperties extends BaseInputProperties {
  max?: string;
  min?: string;
  step?: string;
  type: 'range';
}

export type InputProperties =
  | InputCheckboxProperties
  | InputFileProperties
  | InputNumberProperties
  | InputOtherProperties
  | InputRadioProperties
  | InputRangeProperties;

export interface OptionProperties extends Properties {
  disabled?: boolean;
  selected?: true;
  value?: string;
}

export interface SelectProperties extends Properties {
  disabled?: boolean;
}

export interface TdProperties extends Properties {
  colspan?: string;
}

export interface TextAreaProperties extends Properties {
  disabled?: boolean;
  name?: string;
  placeholder?: string;
  value?: string;
}

export interface SVGGraphicsProperties extends Properties {
  clipPath?: string;
  opacity?: number|string;
  transform?: string;
  transformOrigin?: string;
  vectorEffect?: 'none'|'non-scaling-stroke'|'non-scaling-size'|'non-rotation'|'fixed-position';
}

export interface CircleProperties
    extends SVGGraphicsProperties, SVGFilledProperties, SVGStrokedProperties, Properties {
  cx: number|string;
  cy: number|string;
  r: number|string;
}

export interface GroupProperties
  extends
    Properties,
    SVGFilledProperties,
    SVGGraphicsProperties,
    SVGStrokedProperties,
    TextProperties {
}

export interface LineProperties extends SVGGraphicsProperties, SVGStrokedProperties, Properties {
  x1: number|string;
  y1: number|string;
  x2: number|string;
  y2: number|string;
}

export interface PathProperties
    extends SVGGraphicsProperties, SVGFilledProperties, SVGStrokedProperties, Properties {
  d: string;
}

export interface PatternProperties extends Properties {
  patternUnits?: 'userSpaceOnUse'|'objectBoundingBox';
  patternContentUnits?: 'userSpaceOnUse'|'objectBoundingBox';
  patternTransform?: string;
  x?: number|string;
  y?: number|string;
  width?: number|string;
  height?: number|string;
}

export interface PolygonProperties
    extends SVGGraphicsProperties, SVGFilledProperties, SVGStrokedProperties, Properties {
  points: string;
}

export interface PolylineProperties
    extends SVGGraphicsProperties, SVGFilledProperties, SVGStrokedProperties, Properties {
  points: string;
}

export interface RectProperties
    extends SVGGraphicsProperties, SVGFilledProperties, SVGStrokedProperties, Properties {
  rx?: number|string;
  ry?: number|string;
  width: number|string;
  height: number|string;
  x: number|string;
  y: number|string;
}

// Fill and stroke set here are inherited by every shape inside that doesn't set its own.
export interface SVGProperties extends SVGFilledProperties, SVGStrokedProperties, Properties {
  height?: number|string;
  preserveAspectRatio?: string;
  viewBox?: string;
  width?: number|string;
}

export interface TextProperties
    extends SVGGraphicsProperties, SVGFilledProperties, SVGStrokedProperties, Properties {
  dominantBaseline?:
      'auto'|'text-bottom'|'alphabetic'|'ideographic'|'middle'|'central'|'mathematical'|'hanging'
            |'text-top';
  fontSize?: string;
  fontStretch?: number|string;
  textAnchor?: 'start'|'middle'|'end';
  x?: number|string;
  y?: number|string;
  dx?: number|string;
  dy?: number|string;
}

export type AnyProperties = InputProperties & Properties;
