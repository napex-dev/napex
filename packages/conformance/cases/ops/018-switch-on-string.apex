for (String s : new List<String>{'a', 'A', 'b', 'c', 'z', null}) {
    switch on s {
        when 'a' {
            System.debug('lower a: ' + s);
        }
        when 'b', 'c' {
            System.debug('b or c: ' + s);
        }
        when else {
            System.debug('else: ' + s);
        }
    }
}
