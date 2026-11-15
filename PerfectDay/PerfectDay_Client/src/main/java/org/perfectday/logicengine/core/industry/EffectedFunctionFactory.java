/*
 * To change this template, choose Tools | Templates
 * and open the template in the editor.
 */

package org.perfectday.logicengine.core.industry;

import java.io.File;
import java.io.InputStream;
import org.perfectday.logicengine.core.configuration.Configuration;

/**
 *
 * @author Miguel Angel Lopez Montellano (alakat@gmail.com)
 */
public class EffectedFunctionFactory extends IndexFactory {

    private static EffectedFunctionFactory instance;
    private EffectedFunctionFactory(InputStream is, boolean indexProperties) {
        super(is, indexProperties);
    }

    public static EffectedFunctionFactory getInstance() {
        if(instance==null)
            instance= new EffectedFunctionFactory(Configuration.getInstance().getEffectFile(), false);
        return instance;
    }    
    
    
    @Override
    public Object create(String key) throws Exception {
        key = key.trim();
        return ((Class)this.database.get(key)).getConstructor().newInstance();
    }

}
