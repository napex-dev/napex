Long big = 5000000000L;
switch on big {
    when 5000000000L {
        System.debug('big');
    }
    when else {
        System.debug('else');
    }
}
Long small = 2;
switch on small {
    when 1, 2 {
        System.debug('small');
    }
    when else {
        System.debug('else');
    }
}
