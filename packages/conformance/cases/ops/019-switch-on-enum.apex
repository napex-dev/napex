public enum Color { RED, GREEN, BLUE }
for (Color c : Color.values()) {
    switch on c {
        when RED {
            System.debug('red');
        }
        when GREEN, BLUE {
            System.debug('cool ' + c);
        }
    }
}
Color n = null;
switch on n {
    when null {
        System.debug('no color');
    }
    when else {
        System.debug('some color');
    }
}
