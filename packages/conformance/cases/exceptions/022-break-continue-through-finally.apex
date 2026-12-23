for (Integer i = 0; i < 5; i++) {
    try {
        if (i == 1) {
            continue;
        }
        if (i == 3) {
            break;
        }
        System.debug('body ' + i);
    } finally {
        System.debug('finally ' + i);
    }
}
