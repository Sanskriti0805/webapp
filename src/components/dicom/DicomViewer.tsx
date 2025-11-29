"use client";

/**
 * Core DICOM Viewer Component  
 * Legacy Cornerstone.js for stable medical image viewing
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { 
  RotateCw, 
  FlipVertical, 
  RefreshCw,
  Loader2
} from 'lucide-react';
import { initializeCornerstone } from '@/lib/dicom/cornerstone-init';
import { DicomFile, WindowLevelPreset } from '@/types/dicom';
import { WINDOW_LEVEL_PRESETS } from '@/lib/dicom/dicom-utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// Import cornerstone dynamically to avoid SSR issues
let cornerstone: any;
let cornerstoneTools: any;

interface DicomViewerProps {
  files: DicomFile[];
  currentFileIndex: number;
  onFileChange: (index: number) => void;
  activeTool: string;
  onMetadataExtracted?: (metadata: any) => void;
}

export function DicomViewer({
  files,
  currentFileIndex,
  onFileChange,
  activeTool,
  onMetadataExtracted,
}: DicomViewerProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [windowWidth, setWindowWidth] = useState(400);
  const [windowCenter, setWindowCenter] = useState(40);
  const [rotation, setRotation] = useState(0);
  const [isInverted, setIsInverted] = useState(false);

  const currentFile = files[currentFileIndex];

  // Initialize Cornerstone
  useEffect(() => {
    let mounted = true;

    const init = async () => {
      try {
        // Import cornerstone libraries
        cornerstone = (await import('cornerstone-core')).default;
        cornerstoneTools = (await import('cornerstone-tools')).default;
        
        await initializeCornerstone();
        
        if (mounted) {
          setIsInitialized(true);
        }
      } catch (err) {
        console.error('[DicomViewer] Initialization failed:', err);
        if (mounted) {
          setError('Failed to initialize viewer');
        }
      }
    };

    init();

    return () => {
      mounted = false;
    };
  }, []);

  // Enable viewport
  useEffect(() => {
    if (!isInitialized || !viewportRef.current || !cornerstone) return;

    const element = viewportRef.current;

    try {
      // Enable the element for cornerstone (without tools for now)
      cornerstone.enable(element);
      console.log('[DicomViewer] Viewport enabled');
    } catch (err) {
      console.error('[DicomViewer] Failed to enable viewport:', err);
      // Try to continue anyway - the image might still render
    }

    return () => {
      if (element && cornerstone) {
        try {
          cornerstone.disable(element);
        } catch (err) {
          // Ignore disable errors
        }
      }
    };
  }, [isInitialized]);

  // Load DICOM image
  useEffect(() => {
    if (!isInitialized || !viewportRef.current || !currentFile?.imageId || !cornerstone) return;

    const element = viewportRef.current;

    const loadImage = async () => {
      setIsLoading(true);
      setError(null);

      try {
        console.log('[DicomViewer] Loading image:', currentFile.imageId);
        const image = await cornerstone.loadAndCacheImage(currentFile.imageId);
        console.log('[DicomViewer] Image loaded, dimensions:', image.width, 'x', image.height);
        
        if (!element) return;

        // Display the image with proper viewport settings
        cornerstone.displayImage(element, image);
        console.log('[DicomViewer] Image displayed');
        
        // Get the default viewport and adjust for quality
        const viewport = cornerstone.getDefaultViewportForImage(element, image);
        
        // Preserve aspect ratio and ensure pixel-perfect rendering
        viewport.scale = 1.0; // Start at 1:1 pixel ratio
        
        // Apply the viewport
        cornerstone.setViewport(element, viewport);
        
        // Small delay to ensure DOM updates
        setTimeout(() => {
          if (!element) return;
          
          try {
            // Force resize to ensure canvas matches container
            cornerstone.resize(element, true);
            console.log('[DicomViewer] Resized');

            // Fit to window while preserving quality
            cornerstone.fitToWindow(element);
            console.log('[DicomViewer] Fit to window');
            
            // Check canvas exists and force it to be visible
            const canvas = element.querySelector('canvas');
            if (canvas) {
              console.log('[DicomViewer] Canvas found:', canvas.width, 'x', canvas.height);
              console.log('[DicomViewer] Canvas style BEFORE:', canvas.style.cssText);
              
              // Force canvas to be visible with inline styles
              canvas.style.position = 'absolute';
              canvas.style.top = '0';
              canvas.style.left = '0';
              canvas.style.width = '100%';
              canvas.style.height = '100%';
              canvas.style.display = 'block';
              canvas.style.zIndex = '1';
              canvas.style.objectFit = 'contain';
              canvas.style.imageRendering = 'high-quality';
              // Disable canvas smoothing for sharper medical images
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.imageSmoothingEnabled = false;
              }
              
              console.log('[DicomViewer] Canvas style AFTER:', canvas.style.cssText);
            } else {
              console.error('[DicomViewer] Canvas NOT found in element!');
            }

            // Set initial window/level from image
            const viewport = cornerstone.getViewport(element);
            if (viewport && viewport.voi) {
              setWindowWidth(viewport.voi.windowWidth);
              setWindowCenter(viewport.voi.windowCenter);
              console.log('[DicomViewer] Window/Level set:', viewport.voi);
            }
            
            // Force a render update to ensure pixels are drawn
            cornerstone.updateImage(element);
            console.log('[DicomViewer] Forced render update');
          } catch (err) {
            console.error('[DicomViewer] Post-display error:', err);
          }
        }, 100);

        // Report metadata
        if (onMetadataExtracted && currentFile.metadata) {
          onMetadataExtracted(currentFile.metadata);
        }

        console.log('[DicomViewer] Image loaded successfully');
      } catch (err: any) {
        console.error('[DicomViewer] Failed to load image:', err);
        setError(err.message || 'Failed to load DICOM image');
      } finally {
        setIsLoading(false);
      }
    };

    loadImage();
  }, [isInitialized, currentFile, onMetadataExtracted]);

  // Apply window/level
  const applyWindowLevel = useCallback((width: number, center: number) => {
    if (!viewportRef.current || !cornerstone) return;

    try {
      const viewport = cornerstone.getViewport(viewportRef.current);
      if (viewport) {
        viewport.voi.windowWidth = width;
        viewport.voi.windowCenter = center;
        cornerstone.setViewport(viewportRef.current, viewport);
      }
      setWindowWidth(width);
      setWindowCenter(center);
    } catch (err) {
      console.error('[DicomViewer] Failed to apply window/level:', err);
    }
  }, []);

  // Apply preset
  const applyPreset = useCallback((preset: WindowLevelPreset) => {
    applyWindowLevel(preset.windowWidth, preset.windowCenter);
  }, [applyWindowLevel]);

  // Rotate image
  const rotate = useCallback(() => {
    if (!viewportRef.current || !cornerstone) return;

    try {
      const newRotation = (rotation + 90) % 360;
      const viewport = cornerstone.getViewport(viewportRef.current);
      if (viewport) {
        viewport.rotation = newRotation;
        cornerstone.setViewport(viewportRef.current, viewport);
      }
      setRotation(newRotation);
    } catch (err) {
      console.error('[DicomViewer] Failed to rotate:', err);
    }
  }, [rotation]);

  // Invert image
  const invertImage = useCallback(() => {
    if (!viewportRef.current || !cornerstone) return;

    try {
      const viewport = cornerstone.getViewport(viewportRef.current);
      if (viewport) {
        viewport.invert = !isInverted;
        cornerstone.setViewport(viewportRef.current, viewport);
      }
      setIsInverted(!isInverted);
    } catch (err) {
      console.error('[DicomViewer] Failed to invert:', err);
    }
  }, [isInverted]);

  // Reset viewport
  const resetViewport = useCallback(() => {
    if (!viewportRef.current || !cornerstone) return;

    try {
      cornerstone.reset(viewportRef.current);
      setRotation(0);
      setIsInverted(false);
      
      const viewport = cornerstone.getViewport(viewportRef.current);
      if (viewport && viewport.voi) {
        setWindowWidth(viewport.voi.windowWidth);
        setWindowCenter(viewport.voi.windowCenter);
      }
    } catch (err) {
      console.error('[DicomViewer] Failed to reset:', err);
    }
  }, []);

  if (!isInitialized) {
    return (
      <Card className="bg-slate-900 border-slate-700 p-8">
        <div className="flex flex-col items-center justify-center space-y-4 text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin" />
          <p>Initializing DICOM viewer...</p>
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="bg-slate-900 border-slate-700 p-8">
        <div className="text-center space-y-2">
          <p className="text-red-400">{error}</p>
          <Button onClick={() => setError(null)} variant="outline" size="sm">
            Try Again
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <Card className="bg-slate-800/50 border-slate-700 p-3">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center space-x-2">
            <Select
              value={`${windowWidth}-${windowCenter}`}
              onValueChange={(value) => {
                const preset = WINDOW_LEVEL_PRESETS.find(
                  p => `${p.windowWidth}-${p.windowCenter}` === value
                );
                if (preset) applyPreset(preset);
              }}
            >
              <SelectTrigger className="w-[180px] bg-slate-700 border-slate-600">
                <SelectValue placeholder="W/L Preset" />
              </SelectTrigger>
              <SelectContent>
                {WINDOW_LEVEL_PRESETS.map((preset) => (
                  <SelectItem 
                    key={preset.name} 
                    value={`${preset.windowWidth}-${preset.windowCenter}`}
                  >
                    {preset.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              size="icon"
              onClick={rotate}
              className="bg-slate-700 border-slate-600 hover:bg-slate-600"
            >
              <RotateCw className="w-4 h-4" />
            </Button>

            <Button
              variant="outline"
              size="icon"
              onClick={invertImage}
              className="bg-slate-700 border-slate-600 hover:bg-slate-600"
            >
              <FlipVertical className="w-4 h-4" />
            </Button>

            <Button
              variant="outline"
              size="icon"
              onClick={resetViewport}
              className="bg-slate-700 border-slate-600 hover:bg-slate-600"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>

          <div className="flex items-center space-x-3 text-sm text-slate-300">
            <span>W: {Math.round(windowWidth)}</span>
            <span>L: {Math.round(windowCenter)}</span>
            {files.length > 1 && (
              <span>Image {currentFileIndex + 1} of {files.length}</span>
            )}
          </div>
        </div>

        {/* Window/Level Sliders */}
        <div className="mt-4 space-y-3">
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Window Width: {Math.round(windowWidth)}</label>
            <Slider
              value={[windowWidth]}
              onValueChange={([value]) => applyWindowLevel(value, windowCenter)}
              min={1}
              max={4000}
              step={1}
              className="cursor-pointer"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-400">Window Center: {Math.round(windowCenter)}</label>
            <Slider
              value={[windowCenter]}
              onValueChange={([value]) => applyWindowLevel(windowWidth, value)}
              min={-1024}
              max={3000}
              step={1}
              className="cursor-pointer"
            />
          </div>
        </div>
      </Card>

      {/* Viewport */}
      <Card className="bg-black border-slate-700">
        <div className="relative bg-black" style={{ height: '600px', width: '100%' }}>
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-10">
              <Loader2 className="w-8 h-8 animate-spin text-blue-400" />
            </div>
          )}
          
          <div
            ref={viewportRef}
            style={{ 
              height: '600px',
              width: '100%',
              backgroundColor: '#000',
              display: 'block',
              position: 'relative',
            }}
          >
            {/* Canvas will be injected here by Cornerstone */}
          </div>

          {/* Overlay Information */}
          {currentFile?.metadata && !isLoading && (
            <div className="absolute top-4 left-4 text-white text-sm space-y-1 font-mono bg-black/70 p-3 rounded pointer-events-none z-20">
              <div>{currentFile.metadata.patientName || 'Unknown Patient'}</div>
              <div>{currentFile.metadata.patientId || 'No ID'}</div>
              <div>{currentFile.metadata.studyDescription || 'No Description'}</div>
            </div>
          )}

          {/* Bottom Right Info */}
          {currentFile?.metadata && !isLoading && (
            <div className="absolute bottom-4 right-4 text-white text-xs font-mono bg-black/70 p-2 rounded pointer-events-none z-20">
              <div>{currentFile?.metadata?.modality || 'DICOM'}</div>
              {currentFile?.metadata?.rows && currentFile?.metadata?.columns && (
                <div>{currentFile.metadata.columns} × {currentFile.metadata.rows}</div>
              )}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
