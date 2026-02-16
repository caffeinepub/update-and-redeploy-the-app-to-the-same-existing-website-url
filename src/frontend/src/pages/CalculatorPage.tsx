import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useActor } from '../hooks/useActor';
import type { ChatSession } from '../App';

type CalculatorPageProps = {
  onLogin: (session: ChatSession) => void;
};

const PASSCODES = {
  '81603': { userId: 'abcd', passcode: 'abcd-secret', role: 'user' as const },
  '97515': { userId: 'wxyz', passcode: 'wxyz-secret', role: 'user' as const },
  '1009': { userId: 'admin', passcode: 'admin-secret', role: 'admin' as const },
};

export function CalculatorPage({ onLogin }: CalculatorPageProps) {
  const [display, setDisplay] = useState('0');
  const [advancedMode, setAdvancedMode] = useState(false);
  const [equalsCount, setEqualsCount] = useState(0);
  const [lastDisplay, setLastDisplay] = useState('');
  const { actor } = useActor();

  // Reset equals count when display changes from user input
  useEffect(() => {
    if (display !== lastDisplay && display !== '0') {
      setEqualsCount(0);
    }
  }, [display, lastDisplay]);

  const handleNumberClick = (num: string) => {
    setDisplay((prev) => (prev === '0' ? num : prev + num));
    setEqualsCount(0);
  };

  const handleOperatorClick = (op: string) => {
    setDisplay((prev) => prev + ' ' + op + ' ');
    setEqualsCount(0);
  };

  const handleClear = () => {
    setDisplay('0');
    setEqualsCount(0);
    setLastDisplay('');
  };

  const handleEquals = async () => {
    const currentDisplay = display;
    setLastDisplay(currentDisplay);
    
    // Check if display matches a passcode exactly
    const sessionData = PASSCODES[currentDisplay as keyof typeof PASSCODES];
    
    if (sessionData) {
      const newCount = equalsCount + 1;
      setEqualsCount(newCount);

      // Trigger login after 3 consecutive equals presses
      if (newCount === 3 && actor) {
        try {
          // Authenticate with backend
          const result = await actor.authenticateChatSession(sessionData.passcode);
          
          // Verify the result matches the expected userId
          if (result && result === sessionData.userId) {
            onLogin({
              userId: sessionData.userId,
              role: sessionData.role,
              passcode: sessionData.passcode,
            });
          } else {
            console.error('Authentication failed: userId mismatch or null result');
          }
        } catch (error) {
          console.error('Authentication failed:', error);
        }
      }
      return;
    }

    // Normal calculator behavior
    setEqualsCount(0);
    try {
      const result = eval(display);
      setDisplay(String(result));
    } catch {
      setDisplay('Error');
    }
  };

  const handleAdvancedFunction = (func: string) => {
    setDisplay((prev) => prev + func + '(');
    setEqualsCount(0);
  };

  const normalButtons = [
    { label: '7', action: () => handleNumberClick('7') },
    { label: '8', action: () => handleNumberClick('8') },
    { label: '9', action: () => handleNumberClick('9') },
    { label: '÷', action: () => handleOperatorClick('/') },
    { label: '4', action: () => handleNumberClick('4') },
    { label: '5', action: () => handleNumberClick('5') },
    { label: '6', action: () => handleNumberClick('6') },
    { label: '×', action: () => handleOperatorClick('*') },
    { label: '1', action: () => handleNumberClick('1') },
    { label: '2', action: () => handleNumberClick('2') },
    { label: '3', action: () => handleNumberClick('3') },
    { label: '-', action: () => handleOperatorClick('-') },
    { label: '0', action: () => handleNumberClick('0') },
    { label: '.', action: () => handleNumberClick('.') },
    { label: '=', action: handleEquals },
    { label: '+', action: () => handleOperatorClick('+') },
  ];

  const advancedButtons = [
    { label: 'sin', action: () => handleAdvancedFunction('Math.sin') },
    { label: 'cos', action: () => handleAdvancedFunction('Math.cos') },
    { label: 'tan', action: () => handleAdvancedFunction('Math.tan') },
    { label: '÷', action: () => handleOperatorClick('/') },
    { label: 'π', action: () => handleNumberClick('Math.PI') },
    { label: 'e', action: () => handleNumberClick('Math.E') },
    { label: 'log', action: () => handleAdvancedFunction('Math.log') },
    { label: '×', action: () => handleOperatorClick('*') },
    { label: '√', action: () => handleAdvancedFunction('Math.sqrt') },
    { label: '^', action: () => handleOperatorClick('**') },
    { label: '(', action: () => handleNumberClick('(') },
    { label: '-', action: () => handleOperatorClick('-') },
    { label: ')', action: () => handleNumberClick(')') },
    { label: '.', action: () => handleNumberClick('.') },
    { label: '=', action: handleEquals },
    { label: '+', action: () => handleOperatorClick('+') },
  ];

  const buttons = advancedMode ? advancedButtons : normalButtons;

  return (
    <Card className="w-full max-w-md shadow-2xl">
      <CardContent className="p-6 space-y-4">
        {/* Display */}
        <div className="bg-muted rounded-lg p-4 min-h-[80px] flex items-center justify-end">
          <div className="text-3xl font-mono break-all text-right">{display}</div>
        </div>

        {/* Mode Toggle */}
        <div className="flex items-center justify-between px-2">
          <Label htmlFor="advanced-mode" className="text-sm font-medium">
            Advanced Mode
          </Label>
          <Switch
            id="advanced-mode"
            checked={advancedMode}
            onCheckedChange={setAdvancedMode}
          />
        </div>

        {/* Button Grid */}
        <div className="grid grid-cols-4 gap-2">
          {buttons.map((btn, idx) => (
            <Button
              key={idx}
              onClick={btn.action}
              variant={btn.label === '=' ? 'default' : 'outline'}
              className="h-14 text-lg font-semibold"
            >
              {btn.label}
            </Button>
          ))}
        </div>

        {/* Clear Button */}
        <Button
          onClick={handleClear}
          variant="destructive"
          className="w-full h-12 text-lg font-semibold"
        >
          Clear
        </Button>
      </CardContent>
    </Card>
  );
}
