#!/bin/bash
# $1 = orientation
for s in s1run s1combat s1boss s1land s2sea s2boss s5run s5boss; do echo "$s $1"; node cap.js $s $1 ../cap/$1/$s 2>&1 | grep -v ERR_FAILED | tail -4; done
