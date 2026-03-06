let emitFn = null;

function setEmitter(fn) {
    emitFn = fn;
}

function emit(event, data) {
    if (emitFn) emitFn(event, data);
}

module.exports = { setEmitter, emit };
