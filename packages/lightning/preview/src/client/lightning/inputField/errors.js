// What a failed save says of one field, or of a part of a compound one.

export function messageFor(error, names) {
    const fieldErrors = error?.body?.output?.fieldErrors ?? {};
    const name = names.find((n) => fieldErrors[n]?.length);
    return name ? fieldErrors[name].map((e) => e.message).join(' ') : '';
}
