String pick(String s) {
    switch on s?.toLowerCase() {
        when 'x' {
            return 'ex';
        }
        when else {
            return 'other';
        }
    }
}
Integer val() {
    System.debug('evaluated');
    return 2;
}
System.debug(pick('X'));
System.debug(pick(null));
switch on val() {
    when 1 {
        System.debug('one');
    }
    when 2 {
        System.debug('two');
    }
}
for (Integer i = 0; i < 5; i++) {
    switch on i {
        when 1 {
            continue;
        }
        when 3 {
            break;
        }
    }
    System.debug('i=' + i);
}
