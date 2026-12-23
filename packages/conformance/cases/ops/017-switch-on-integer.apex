for (Integer i : new List<Integer>{1, 2, 3, 4, null}) {
    switch on i {
        when 1 {
            System.debug('one');
        }
        when 2, 3 {
            System.debug('two or three');
        }
        when null {
            System.debug('null');
        }
        when else {
            System.debug('other ' + i);
        }
    }
}
Integer k = 9;
switch on k {
    when 1 {
        System.debug('no else, no match');
    }
}
System.debug('after');
