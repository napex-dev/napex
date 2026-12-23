// A field's value in a form: what the record holds, what the component set, what was typed, and what reset goes back to.

export const blank = () => ({ record: undefined, preset: undefined, current: undefined, baseline: undefined, edited: false, loaded: false });

const emptied = (value) => (value === '' || value === undefined ? null : value);

export function same(a, b) {
    if (a && b && typeof a === 'object' && typeof b === 'object') {
        return Object.keys({ ...a, ...b }).every((key) => same(a[key], b[key]));
    }
    return emptied(a) === emptied(b);
}

const initialOf = (state) => (state.preset === undefined ? state.record : state.preset);

/** The `value` attribute: before the record comes it is where the field starts, later it is an edit. */
export function given(state, value) {
    state.current = value;
    if (state.loaded) state.edited = true;
    else state.preset = value;
}

export function loaded(state, record) {
    state.record = record;
    state.loaded = true;
    if (state.edited) return;
    state.current = initialOf(state);
    state.baseline = state.current;
}

export function typed(state, value) {
    state.current = value;
    state.edited = true;
}

export function reset(state) {
    state.current = initialOf(state);
    state.baseline = state.current;
    state.edited = false;
}

/** After a save: what is there now is what the record holds. */
export function clean(state) {
    state.baseline = state.current;
    state.preset = undefined;
    state.edited = false;
}

export const isDirty = (state) => !same(state.current, state.baseline);
